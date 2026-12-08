import { ASSET_EXT, assetPath, MAX_UPLOAD, slugify, validAsset, validSlug } from "../src/shared";
import type { Env } from "./env";
import { GitHub } from "./github";

export { Room } from "./room";

const MIME: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", webm: "video/webm",
};

// ---------- presenter auth: an HMAC-signed cookie, checked on every request ----------

const enc = new TextEncoder();
let hmacKey: Promise<CryptoKey> | undefined;
const sign = async (env: Env, v: string) => {
  hmacKey ??= crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey, enc.encode(v)));
};
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
/** Constant-time comparison of two strings of any length. */
const sameSecret = async (env: Env, a: string, b: string) => crypto.subtle.timingSafeEqual(await sign(env, a), await sign(env, b));

const cookie = (req: Request, name: string) =>
  req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

async function isPresenter(req: Request, env: Env) {
  const t = cookie(req, "auth");
  return t !== undefined && (await sameSecret(env, t, hex(await sign(env, "presenter"))));
}

const text = (body: string, status: number) => new Response(body, { status });
const forbidden = () => text("presenter only", 403);

export default {
  // GitHub failures (bad token, rate limit) reach the page as a readable 502 instead of Cloudflare's bare 1101.
  fetch: (req, env, ctx) => route(req, env, ctx).catch((err: unknown) => text(err instanceof Error ? err.message : String(err), 502)),
} satisfies ExportedHandler<Env>;

async function route(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!env.PRESENTER_PASSWORD || !env.SESSION_SECRET || !env.GITHUB_TOKEN) {
    return text("Server is missing secrets: set PRESENTER_PASSWORD, SESSION_SECRET and GITHUB_TOKEN.", 500);
  }
  const url = new URL(req.url);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  const sid = cookie(req, "sid") ?? crypto.randomUUID();
  const presenter = await isPresenter(req, env);
  const github = new GitHub(env);

  const page = async (file: string) => {
    const res = await env.ASSETS.fetch(new URL(file, url));
    const out = new Response(res.body, res);
    out.headers.append("set-cookie", `sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`);
    out.headers.set("cache-control", "no-store");
    return out;
  };
  /** Forwards to the deck's room. Identity headers are always overwritten, never taken from the client. */
  const toRoom = (slug: string, op: string, init: { method?: string; body?: BodyInit | null; headers?: HeadersInit } = {}) => {
    const headers = new Headers(init.headers);
    headers.set("x-slug", slug);
    headers.set("x-presenter", presenter ? "1" : "0");
    headers.set("x-sid", sid);
    return env.ROOMS.get(env.ROOMS.idFromName(slug)).fetch(`https://room/${op}`, { method: init.method ?? "GET", headers, body: init.body ?? null });
  };
  const exists = async (slug: string) => (await toRoom(slug, "meta")).ok;

  const { pathname } = url;
  if (pathname === "/") return page("/library.html");
  if (pathname === "/me") return Response.json({ role: presenter ? "presenter" : "viewer" });

  if (pathname === "/login") {
    if (req.method !== "POST") return text("", 405);
    const { password } = (await req.json().catch(() => ({}))) as { password?: unknown };
    if (typeof password !== "string" || !(await sameSecret(env, password, env.PRESENTER_PASSWORD))) return text("", 401);
    const res = new Response(null, { status: 204 });
    res.headers.append("set-cookie", `auth=${hex(await sign(env, "presenter"))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`);
    return res;
  }

  if (pathname === "/api/decks") {
    if (!presenter) return forbidden();
    const slugs = (await github.tree()).map((f) => /^decks\/([^/]+)\/deck\.md$/.exec(f.path)?.[1]).filter((s): s is string => !!s && validSlug(s));
    if (req.method === "GET") {
      const metas = await Promise.all(slugs.map(async (s) => (await toRoom(s, "meta")).json() as Promise<{ slug: string; title: string }>));
      return Response.json(metas.sort((a, b) => a.title.localeCompare(b.title)));
    }
    const { title } = (await req.json().catch(() => ({}))) as { title?: unknown };
    if (typeof title !== "string" || !title.trim() || title.length > 100) return text("title required", 400);
    const base = slugify(title.trim());
    let slug = base;
    for (let n = 2; slugs.includes(slug); n++) slug = `${base}-${n}`;
    return toRoom(slug, "create", { method: "POST", body: JSON.stringify({ title: title.trim() }) });
  }

  if (pathname === "/ws") {
    const slug = url.searchParams.get("deck") ?? "";
    if (!validSlug(slug) || req.headers.get("upgrade") !== "websocket") return text("expected a websocket for a deck", 400);
    return toRoom(slug, "ws", { headers: req.headers });
  }

  const m = /^\/d\/([^/]+)(?:\/(.*))?$/.exec(pathname);
  if (!m) return env.ASSETS.fetch(req); // style.css, client.js, …
  const slug = m[1]!;
  if (!validSlug(slug)) return text("no such deck", 404);
  const sub = m[2] ?? "";

  if (sub === "" && req.method === "GET") return (await exists(slug)) ? page("/index.html") : text("no such deck", 404);
  if (sub === "deck.json") return toRoom(slug, "deck.json");

  const asset = /^assets\/([^/]+)$/.exec(sub)?.[1];
  if (asset !== undefined) {
    if (!validAsset(asset) || !ASSET_EXT.test(asset)) return text("bad name", 400);
    const key = new Request(new URL(`/d/${slug}/assets/${asset}`, url));
    if (req.method === "DELETE") {
      if (!presenter) return forbidden();
      await github.remove(assetPath(slug, asset), `deck(${slug}): delete ${asset}`);
      await caches.default.delete(key);
      return new Response(null, { status: 204 });
    }
    const hit = await caches.default.match(req); // honours Range, which Safari needs for video
    if (hit) return hit;
    const raw = await github.readRaw(assetPath(slug, asset));
    if (!raw) return text("not found", 404);
    const res = new Response(raw.body, {
      headers: { "content-type": MIME[asset.split(".").pop()!.toLowerCase()]!, "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" },
    });
    ctx.waitUntil(caches.default.put(key, res.clone()));
    return res;
  }

  if (!presenter) return sub === "edit" ? Response.redirect(new URL("/", url).href, 302) : forbidden();

if (sub === "" && req.method === "DELETE") {
  const prefix = `decks/${slug}/`;
  // deck.md goes last, so a deck that fails half way still shows in the library and can be deleted again.
  const files = (await github.tree()).map((f) => f.path).filter((p) => p.startsWith(prefix)).sort((a, b) => Number(a.endsWith("/deck.md")) - Number(b.endsWith("/deck.md")));
  if (!files.length) return text("no such deck", 404);
  for (const path of files) {
    await github.remove(path, `deck(${slug}): delete`);
    if (path.startsWith(`${prefix}assets/`)) await caches.default.delete(new Request(new URL(`/d/${slug}/${path.slice(prefix.length)}`, url)));
  }
  await toRoom(slug, "delete", { method: "POST" });
  return new Response(null, { status: 204 });
}

  if (sub === "edit") return page("/editor.html");
  if (sub === "raw") return toRoom(slug, "raw", { method: req.method, body: req.method === "PUT" ? await req.text() : null });
  if (sub === "publish" && req.method === "POST") return toRoom(slug, "publish", { method: "POST" });
  if (sub === "meta") return toRoom(slug, "meta");
  if (sub === "assets") {
    const prefix = `decks/${slug}/assets/`;
    const files = (await github.tree())
      .filter((f) => f.path.startsWith(prefix) && validAsset(f.path.slice(prefix.length)) && ASSET_EXT.test(f.path))
      .map((f) => ({ name: f.path.slice(prefix.length), size: f.size }));
    return Response.json(files);
  }
  if (sub === "upload" && req.method === "POST") {
    const name = (url.searchParams.get("name") ?? "").toLowerCase().replace(/[^\w.-]+/g, "-").replace(/^[.-]+/, "");
    if (!validAsset(name) || !ASSET_EXT.test(name)) return text("png, jpg, gif, webp, mp4 or webm only", 400);
    if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD) return text("too large (25 MB max)", 413);
    if (!(await exists(slug))) return text("no such deck", 404);
    const body = new Uint8Array(await req.arrayBuffer());
    if (body.byteLength > MAX_UPLOAD) return text("too large (25 MB max)", 413);
    await github.write(assetPath(slug, name), body, `deck(${slug}): add ${name}`, (await github.sha(assetPath(slug, name))) ?? undefined);
    await caches.default.delete(new Request(new URL(`/d/${slug}/assets/${name}`, url)));
    return Response.json({ name });
  }
  return text("not found", 404);
}
