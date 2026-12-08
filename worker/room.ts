import { DurableObject } from "cloudflare:workers";
import { parseDeck, type Slide } from "../src/deck";
import { deckPath, REACTIONS, starterDeck, titleOf } from "../src/shared";
import { widgets } from "#widgets";
import { Conflict, GitHub } from "./github";
import type { Env } from "./env";

type Live = { slide: number; step: number };
/** Per-connection data, kept on the socket so it survives hibernation. */
type Att = { presenter: boolean; sid: string; lastAct: number };
/** `draft` is what everyone sees; `published` is what GitHub has at `sha`. */
type Deck = { slug: string; draft: string; published: string; sha: string };

const json = (data: unknown, status = 200) => Response.json(data, { status });
const widgetOf = (s: Slide | undefined) => (s?.widget ? widgets[s.widget.type] : undefined);

/**
 * One instance per deck (named by slug). Holds the audience's WebSockets, the live position,
 * answers, and the editing draft. All of it is in Durable Object storage, so a restart or a
 * redeploy keeps the room as it was. GitHub is only touched to load the deck and to publish.
 */
export class Room extends DurableObject<Env> {
  private deck: Deck | undefined;
  private slides: Slide[] = [];
  private live: Live = { slide: 0, step: 0 };
  private enteredAt = Date.now();
  private answers: Record<number, Record<string, unknown>> = {};
  private checkedAt = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get(["deck", "live", "enteredAt", "answers"]);
      this.deck = saved.get("deck") as Deck | undefined;
      this.live = (saved.get("live") as Live | undefined) ?? this.live;
      this.enteredAt = (saved.get("enteredAt") as number | undefined) ?? this.enteredAt;
      this.answers = (saved.get("answers") as Room["answers"] | undefined) ?? {};
      if (this.deck) this.slides = parseDeck(this.deck.draft, this.deck.slug);
    });
  }

  private get github() {
    return new GitHub(this.env);
  }

  /** Loads the deck from GitHub on first use; later, picks up commits made outside the editor. */
  private async load(slug: string): Promise<boolean> {
    const stale = Date.now() - this.checkedAt > 60_000;
    if (this.deck && !(stale && this.deck.draft === this.deck.published)) return true;
    this.checkedAt = Date.now();
    let file: Awaited<ReturnType<GitHub["readText"]>>;
    try {
      file = await this.github.readText(deckPath(slug));
    } catch (err) {
      if (this.deck) return true; // GitHub unreachable or rate limited: keep serving the copy we have
      throw err;
    }
    if (!file) return !!this.deck;
    if (this.deck?.sha === file.sha) return true;
    await this.setDeck({ slug, draft: file.text, published: file.text, sha: file.sha });
    this.broadcast({ t: "reload" });
    return true;
  }

  private async setDeck(deck: Deck) {
    this.slides = parseDeck(deck.draft, deck.slug);
    this.deck = deck;
    if (this.live.slide >= this.slides.length) this.live = { slide: 0, step: 0 };
    this.live.step = Math.min(this.live.step, this.slides[this.live.slide]!.steps);
    await this.ctx.storage.put({ deck, live: this.live });
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const slug = req.headers.get("x-slug")!;
    const presenter = req.headers.get("x-presenter") === "1";
    const op = url.pathname.slice(1);

    if (op === "create") {
      if (await this.github.readText(deckPath(slug))) return json({ error: "exists" }, 409);
      const { title } = (await req.json()) as { title: string };
      const text = starterDeck(title);
      const sha = await this.github.write(deckPath(slug), text, `deck(${slug}): create`);
      await this.setDeck({ slug, draft: text, published: text, sha });
      return json({ slug });
    }

    if (op === "delete") {
      // The files are already gone from GitHub; forget the room so a new deck with this slug starts clean.
      for (const ws of this.sockets()) ws.close(1000, "deck deleted");
      await this.ctx.storage.deleteAll();
      this.deck = undefined;
      this.slides = [];
      this.live = { slide: 0, step: 0 };
      this.answers = {};
      return new Response(null, { status: 204 });
    }

    if (!(await this.load(slug))) return new Response("no such deck", { status: 404 });
    const deck = this.deck!;

    switch (op) {
      case "ws": {
        const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
        this.ctx.acceptWebSocket(server);
        server.serializeAttachment({ presenter, sid: req.headers.get("x-sid")!, lastAct: 0 } satisfies Att);
        this.publishState();
        return new Response(null, { status: 101, webSocket: client });
      }
      case "deck.json":
        return json(presenter ? this.slides : this.slides.map(({ notes: _, ...s }) => s));
      case "meta":
        return json({ slug, title: titleOf(deck.draft, slug), unpublished: deck.draft !== deck.published });
      case "raw":
        if (req.method === "GET") return new Response(deck.draft);
        try {
          await this.setDeck({ ...deck, draft: await req.text() });
        } catch (err) {
          return new Response((err as Error).message, { status: 400 }); // keep the last good draft
        }
        this.broadcast({ t: "reload" });
        return json({ unpublished: this.deck!.draft !== this.deck!.published });
      case "publish": {
        if (deck.draft === deck.published) return json({ unpublished: false });
        try {
          const sha = await this.github.write(deckPath(slug), deck.draft, `deck(${slug}): publish`, deck.sha);
          await this.setDeck({ ...deck, published: deck.draft, sha });
        } catch (err) {
          if (!(err instanceof Conflict)) throw err;
          // Remember GitHub's newer version, so a second Publish replaces it on purpose.
          const latest = await this.github.readText(deckPath(slug));
          if (latest) await this.setDeck({ ...deck, published: latest.text, sha: latest.sha });
          return new Response("Someone changed this deck on GitHub since you opened it. Publish again to replace their version with yours.", { status: 409 });
        }
        return json({ unpublished: false });
      }
    }
    return new Response("not found", { status: 404 });
  }

  // ---------- live room ----------

  private sockets() {
    return this.ctx.getWebSockets();
  }

  private broadcast(msg: object, except?: WebSocket) {
    const text = JSON.stringify(msg);
    for (const ws of this.sockets()) if (ws !== except && ws.readyState === WebSocket.OPEN) ws.send(text);
  }

  private snapshot(online = this.sockets().filter((w) => w.readyState === WebSocket.OPEN).length) {
    const results: Record<number, unknown> = {};
    this.slides.forEach((s, i) => {
      const w = widgetOf(s);
      if (!w?.tally) return;
      // shortcut: answers are keyed by slide index, so reordering slides misaligns old answers; key by id if that matters
      const given = Object.values(this.answers[i] ?? {}).filter((v) => w.accept?.(s.widget!.cfg, v));
      results[i] = w.tally(s.widget!.cfg, given);
    });
    return { t: "state", ...this.live, results, online, elapsed: Date.now() - this.enteredAt };
  }

  private publishState(online?: number) {
    this.broadcast(this.snapshot(online));
  }

  /** Viewer actions that reach everyone are capped at about 4 a second per connection. */
  private tooFast(ws: WebSocket, att: Att) {
    const now = Date.now();
    if (now - att.lastAct < 250) return true;
    ws.serializeAttachment({ ...att, lastAct: now });
    return false;
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const att = ws.deserializeAttachment() as Att;
    let m: { t?: string; slide?: unknown; step?: unknown; value?: unknown; emoji?: unknown; x?: unknown; y?: unknown };
    try {
      m = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (m.t === "react") {
      if (typeof m.emoji !== "string" || !REACTIONS.includes(m.emoji) || this.tooFast(ws, att)) return;
      return this.broadcast({ t: "react", emoji: m.emoji });
    }
    if (m.t === "pointer" && att.presenter) {
      const ok = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
      return this.broadcast(ok(m.x) && ok(m.y) ? { t: "pointer", x: m.x, y: m.y } : { t: "pointer", x: null, y: null }, ws);
    }
    if (m.t === "confetti" && att.presenter) return this.broadcast({ t: "confetti" });

    const { slide, step, value } = m;
    if (!Number.isInteger(slide) || !this.slides[slide as number]) return;
    const s = this.slides[slide as number]!;

    if (m.t === "nav" && att.presenter) {
      if (!Number.isInteger(step) || (step as number) < 0 || (step as number) > s.steps) return;
      if (slide !== this.live.slide) this.enteredAt = Date.now();
      this.live = { slide: slide as number, step: step as number };
      await this.ctx.storage.put({ live: this.live, enteredAt: this.enteredAt });
    } else if (m.t === "answer" && widgetOf(s)?.accept?.(s.widget!.cfg, value) && !this.tooFast(ws, att)) {
      (this.answers[slide as number] ??= {})[att.sid] = value;
      await this.ctx.storage.put("answers", this.answers);
    } else return;

    this.publishState();
  }

  // The runtime already answers the client's close frame (current compatibility date), so no ws.close() here.
  async webSocketClose(ws: WebSocket) {
    this.publishState(this.sockets().filter((w) => w !== ws && w.readyState === WebSocket.OPEN).length);
  }
}
