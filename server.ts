import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { basename } from "node:path";
import { parseDeck, type Slide } from "./src/deck";
import { REACTIONS } from "./src/shared";
import { ASSET_EXT, assetFile, createDeck, deckFile, listDecks, validAsset, validSlug } from "./src/decks";

const PASSWORD = process.env.PRESENTER_PASSWORD;
if (!PASSWORD) throw new Error("Set PRESENTER_PASSWORD (see .env.example)");
const SECRET = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest();
const sameSecret = (a: string, b: string) => timingSafeEqual(sign(a), sign(b));
const PRESENTER_TOKEN = sign("presenter").toString("hex");
const MAX_UPLOAD = 25 * 1024 * 1024;

const built = await Bun.build({
  entrypoints: ["src/client.ts", "src/library.ts", "src/editor.ts"],
  minify: true,
});
if (!built.success) throw new AggregateError(built.logs, "client build failed");
const bundles = new Map(await Promise.all(built.outputs.map(async (o) => [basename(o.path), await o.text()] as const)));

// One room per deck. In memory: live position and votes reset on restart.
type Room = {
  slug: string;
  slides: Slide[];
  live: { slide: number; step: number };
  votes: Map<number, Map<string, number>>;
  online: number;
};
const rooms = new Map<string, Room>();

async function getRoom(slug: string) {
  if (!validSlug(slug)) return;
  const known = rooms.get(slug);
  if (known) return known;
  const file = Bun.file(deckFile(slug));
  if (!(await file.exists())) return;
  const room: Room = { slug, slides: parseDeck(await file.text(), slug), live: { slide: 0, step: 0 }, votes: new Map(), online: 0 };
  rooms.set(slug, room);
  return room;
}

function snapshot(room: Room) {
  const counts: Record<number, number[]> = {};
  room.slides.forEach((s, i) => {
    if (s.widget?.type !== "poll") return;
    const c = (s.widget.cfg as { options: string[] }).options.map(() => 0);
    // shortcut: votes are keyed by slide index, so reordering slides misaligns old votes; key by id if that matters
    room.votes.get(i)?.forEach((opt) => opt < c.length && c[opt]!++);
    counts[i] = c;
  });
  return JSON.stringify({ t: "state", ...room.live, counts, online: room.online });
}

const cookie = (req: Request, name: string) =>
  req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
const isPresenter = (req: Request) => {
  const t = cookie(req, "auth");
  return t !== undefined && sameSecret(t, PRESENTER_TOKEN);
};
const forbidden = () => new Response("presenter only", { status: 403 });

type Data = { slug: string; presenter: boolean; sid: string; lastReact: number };

const server = Bun.serve<Data>({
  port: Number(process.env.PORT ?? 3000),
  maxRequestBodySize: MAX_UPLOAD,
  async fetch(req, srv) {
    const url = new URL(req.url);
    const sid = cookie(req, "sid") ?? randomUUID();
    const headers = new Headers();
    headers.append("set-cookie", `sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
    const presenter = isPresenter(req);
    const { pathname } = url;

    if (pathname === "/") return new Response(Bun.file("public/library.html"), { headers });
    if (pathname === "/style.css") return new Response(Bun.file("public/style.css"));
    const js = /^\/(client|library|editor)\.js$/.exec(pathname);
    if (js) return new Response(bundles.get(`${js[1]}.js`), { headers: { "content-type": "text/javascript" } });
    if (pathname === "/me") return Response.json({ role: presenter ? "presenter" : "viewer" });

    if (pathname === "/login") {
      if (req.method !== "POST") return new Response(null, { status: 405 });
      const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
      if (typeof password !== "string" || !sameSecret(password, PASSWORD)) return new Response(null, { status: 401 });
      headers.append("set-cookie", `auth=${PRESENTER_TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
      return new Response(null, { status: 204, headers });
    }

    if (pathname === "/api/decks") {
      if (!presenter) return forbidden();
      if (req.method === "GET") return Response.json(await listDecks());
      const { title } = (await req.json().catch(() => ({}))) as { title?: unknown };
      if (typeof title !== "string" || !title.trim() || title.length > 100) return new Response("title required", { status: 400 });
      return Response.json({ slug: await createDeck(title.trim()) });
    }

    if (pathname === "/ws") {
      const room = await getRoom(url.searchParams.get("deck") ?? "");
      if (!room) return new Response("no such deck", { status: 404 });
      return srv.upgrade(req, { data: { slug: room.slug, presenter, sid, lastReact: 0 }, headers }) ? undefined : new Response("expected websocket", { status: 400 });
    }

    const m = /^\/d\/([^/]+)(?:\/(.*))?$/.exec(pathname);
    if (!m) return new Response("not found", { status: 404 });
    const room = await getRoom(m[1]!);
    if (!room) return new Response("no such deck", { status: 404 });
    const sub = m[2] ?? "";

    if (sub === "") return new Response(Bun.file("public/index.html"), { headers });
    if (sub === "deck.json") return Response.json(presenter ? room.slides : room.slides.map(({ notes: _, ...s }) => s));

    const asset = /^assets\/([^/]+)$/.exec(sub)?.[1];
    if (asset) {
      if (!validAsset(asset)) return new Response("bad name", { status: 400 });
      const file = Bun.file(assetFile(room.slug, asset));
      return (await file.exists()) ? new Response(file) : new Response("not found", { status: 404 });
    }

    if (!presenter) return sub === "edit" ? Response.redirect("/", 302) : forbidden();

    if (sub === "edit") return new Response(Bun.file("public/editor.html"));
    if (sub === "raw" && req.method === "GET") return new Response(Bun.file(deckFile(room.slug)));
    if (sub === "raw" && req.method === "PUT") {
      const text = await req.text();
      let slides: Slide[];
      try {
        slides = parseDeck(text, room.slug);
      } catch (err) {
        return new Response((err as Error).message, { status: 400 }); // keep the last good deck on disk
      }
      await Bun.write(deckFile(room.slug), text);
      room.slides = slides;
      if (room.live.slide >= slides.length) room.live = { slide: 0, step: 0 };
      room.live.step = Math.min(room.live.step, slides[room.live.slide]!.steps);
      server.publish(`deck:${room.slug}`, JSON.stringify({ t: "reload" }));
      return new Response(null, { status: 204 });
    }
    if (sub === "upload" && req.method === "POST") {
      const name = (url.searchParams.get("name") ?? "").toLowerCase().replace(/[^\w.-]+/g, "-").replace(/^[.-]+/, "");
      if (!validAsset(name) || !ASSET_EXT.test(name)) return new Response("png, jpg, gif, webp, mp4 or webm only", { status: 400 });
      const body = await req.arrayBuffer();
      if (body.byteLength > MAX_UPLOAD) return new Response("too large", { status: 413 });
      await Bun.write(assetFile(room.slug, name), body);
      return Response.json({ name });
    }
    return new Response("not found", { status: 404 });
  },
  websocket: {
    open(ws) {
      const room = rooms.get(ws.data.slug)!;
      room.online++;
      ws.subscribe(`deck:${room.slug}`);
      server.publish(`deck:${room.slug}`, snapshot(room));
    },
    close(ws) {
      const room = rooms.get(ws.data.slug)!;
      room.online--;
      server.publish(`deck:${room.slug}`, snapshot(room));
    },
    message(ws, raw) {
      const room = rooms.get(ws.data.slug)!;
      let m: { t?: string; slide?: unknown; step?: unknown; option?: unknown };
      try {
        m = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (m.t === "react") {
        const { emoji } = m as { emoji?: unknown };
        const now = Date.now();
        if (typeof emoji !== "string" || !REACTIONS.includes(emoji) || now - ws.data.lastReact < 250) return;
        ws.data.lastReact = now;
        server.publish(`deck:${room.slug}`, JSON.stringify({ t: "react", emoji }));
        return;
      }
      const { slide, step, option } = m;
      if (!Number.isInteger(slide) || !room.slides[slide as number]) return;
      const s = room.slides[slide as number]!;

      if (m.t === "nav" && ws.data.presenter) {
        if (!Number.isInteger(step) || (step as number) < 0 || (step as number) > s.steps) return;
        room.live = { slide: slide as number, step: step as number };
      } else if (m.t === "vote" && s.widget?.type === "poll") {
        if (!Number.isInteger(option) || !(s.widget.cfg as { options: string[] }).options[option as number]) return;
        const bySid = room.votes.get(slide as number) ?? new Map();
        bySid.set(ws.data.sid, option as number);
        room.votes.set(slide as number, bySid);
      } else return;

      server.publish(`deck:${room.slug}`, snapshot(room));
    },
  },
});

console.log(`http://localhost:${server.port}`);
