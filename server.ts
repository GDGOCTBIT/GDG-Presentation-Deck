import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { parseDeck } from "./src/deck";

const PASSWORD = process.env.PRESENTER_PASSWORD;
if (!PASSWORD) throw new Error("Set PRESENTER_PASSWORD (see .env.example)");
const SECRET = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest();
const sameSecret = (a: string, b: string) => timingSafeEqual(sign(a), sign(b));
const PRESENTER_TOKEN = sign("presenter").toString("hex");

const deck = parseDeck(await Bun.file("decks/git-workshop.md").text());
const client = await Bun.build({ entrypoints: ["src/client.ts"], minify: true });
if (!client.success) throw new AggregateError(client.logs, "client build failed");
const clientJs = await client.outputs[0]!.text();

// In memory: state resets on restart. Move to bun:sqlite if votes must survive.
const live = { slide: 0, step: 0 };
const votes = new Map<number, Map<string, number>>(); // slide -> sid -> option

function snapshot() {
  const counts: Record<number, number[]> = {};
  deck.forEach((s, i) => {
    if (s.widget?.type !== "poll") return;
    const c = s.widget.options.map(() => 0);
    votes.get(i)?.forEach((opt) => c[opt]!++);
    counts[i] = c;
  });
  return JSON.stringify({ t: "state", ...live, counts });
}

const cookie = (req: Request, name: string) =>
  req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

const isPresenter = (req: Request) => {
  const t = cookie(req, "auth");
  return t !== undefined && sameSecret(t, PRESENTER_TOKEN);
};

type Data = { presenter: boolean; sid: string };

const server = Bun.serve<Data>({
  port: Number(process.env.PORT ?? 3000),
  async fetch(req, srv) {
    const url = new URL(req.url);
    const sid = cookie(req, "sid") ?? randomUUID();
    const headers = new Headers();
    headers.append("set-cookie", `sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);

    switch (url.pathname) {
      case "/ws":
        return srv.upgrade(req, { data: { presenter: isPresenter(req), sid }, headers })
          ? undefined
          : new Response("expected websocket", { status: 400 });
      case "/":
        return new Response(Bun.file("public/index.html"), { headers });
      case "/style.css":
        return new Response(Bun.file("public/style.css"));
      case "/client.js":
        return new Response(clientJs, { headers: { "content-type": "text/javascript" } });
      case "/deck.json":
        return Response.json(deck);
      case "/me":
        return Response.json({ role: isPresenter(req) ? "presenter" : "viewer" });
      case "/login": {
        if (req.method !== "POST") return new Response(null, { status: 405 });
        const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
        if (typeof password !== "string" || !sameSecret(password, PASSWORD)) {
          return new Response(null, { status: 401 });
        }
        headers.append("set-cookie", `auth=${PRESENTER_TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
        return new Response(null, { status: 204, headers });
      }
    }
    return new Response("not found", { status: 404 });
  },
  websocket: {
    open(ws) {
      ws.subscribe("room");
      ws.send(snapshot());
    },
    message(ws, raw) {
      let m: { t?: string; slide?: unknown; step?: unknown; option?: unknown };
      try {
        m = JSON.parse(String(raw));
      } catch {
        return;
      }
      const { slide, step, option } = m;
      if (!Number.isInteger(slide) || !deck[slide as number]) return;
      const s = deck[slide as number]!;

      if (m.t === "nav" && ws.data.presenter) {
        if (!Number.isInteger(step) || (step as number) < 0 || (step as number) > s.steps) return;
        live.slide = slide as number;
        live.step = step as number;
      } else if (m.t === "vote" && s.widget?.type === "poll") {
        if (!Number.isInteger(option) || !s.widget.options[option as number]) return;
        const bySid = votes.get(slide as number) ?? new Map();
        bySid.set(ws.data.sid, option as number);
        votes.set(slide as number, bySid);
      } else return;

      server.publish("room", snapshot());
    },
  },
});

console.log(`http://localhost:${server.port}`);
