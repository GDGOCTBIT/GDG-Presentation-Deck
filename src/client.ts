import qrcode from "qrcode-generator";
import { openCanvas } from "./canvas";
import type { Slide } from "./deck";
import { REACTIONS } from "./shared";
import { themeButton, toggleTheme } from "./theme";
import { widgets } from "../widgets";
import { h, type Ctx, type Mounted } from "../widgets/types";

type Pos = { slide: number; step: number };
type Overlay = "qr" | "help" | null;

const slug = location.pathname.split("/")[2]!;
// ?preview is the editor's iframe: local navigation only, no socket, position kept in the hash.
const preview = new URLSearchParams(location.search).has("preview");
const deck: Slide[] = await (await fetch(`/d/${slug}/deck.json`)).json();
const { role }: { role: "presenter" | "viewer" } = await (await fetch("/me")).json();
const presenter = role === "presenter";
const drives = presenter && !preview;
const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const app = $("#app");
const hud = $("#hud");
const progress = $("#progress");
const notes = $("#notes");
const floats = $("#floats");
const laser = document.body.appendChild(h("div", { id: "laser", hidden: true }));
const overlayEl = document.body.appendChild(h("div", { id: "overlay", hidden: true }));
const titles = deck.map((s, i) => new DOMParser().parseFromString(s.html, "text/html").querySelector("h1, h2")?.textContent ?? `Slide ${i + 1}`);

const [hs, ht, hc] = location.hash.slice(1).split(".").map(Number);
let live: Pos = { slide: 0, step: 0 };
let view: Pos = preview && deck[hs ?? -1] ? { slide: hs!, step: Math.min(ht || 0, deck[hs!]!.steps) } : live;
let following = true;
let online = 0;
let showNotes = false;
let laserOn = false;
let overlay: Overlay = null;
let shownOverlay: Overlay = null;
let results: Record<number, unknown> = {};
const mine = new Map<number, unknown>();
let liveSince = performance.now(); // local clock time when the room entered the live slide
let openedAt = performance.now();
let shown: Pos = { slide: -1, step: -1 };
let mounted: Mounted | undefined;
let socket: WebSocket | undefined;
let canvas: ReturnType<typeof openCanvas> | undefined;

const send = (msg: object) => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify(msg));

const at = (col: number, row: number) => deck.findIndex((s) => s.col === col && s.row === row);

/** Arrow keys walk the grid: ← → between columns, ↑ ↓ within one. Steps on the current slide come first. */
function move(p: Pos, dir: "left" | "right" | "up" | "down"): Pos {
  const s = deck[p.slide]!;
  const forward = dir === "right" || dir === "down";
  if (forward && p.step < s.steps) return { ...p, step: p.step + 1 };
  if (!forward && p.step > 0) return { ...p, step: p.step - 1 };
  const i = { right: at(s.col + 1, 0), left: at(s.col - 1, 0), down: at(s.col, s.row + 1), up: at(s.col, s.row - 1) }[dir];
  if (i < 0) return p;
  return { slide: i, step: forward ? 0 : deck[i]!.steps };
}

/** Space and the ‹ › buttons go through every slide in order, down each column. */
const next = (p: Pos): Pos =>
  p.step < deck[p.slide]!.steps ? { ...p, step: p.step + 1 }
  : p.slide < deck.length - 1 ? { slide: p.slide + 1, step: 0 }
  : p;
const prev = (p: Pos): Pos =>
  p.step > 0 ? { ...p, step: p.step - 1 }
  : p.slide > 0 ? { slide: p.slide - 1, step: deck[p.slide - 1]!.steps }
  : p;

function go(to: Pos) {
  if (drives) return void send({ t: "nav", ...to });
  following = false; // a viewer who navigates leaves the live feed until "Back to live"
  view = to;
  render();
}

// ---------- effects ----------

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function float(emoji: string) {
  if (floats.childElementCount > 40) return; // a burst of reactions should not flood the DOM
  const el = h("span", { className: "float" }, emoji);
  el.style.left = `${70 + Math.random() * 25}%`;
  el.addEventListener("animationend", () => el.remove());
  floats.append(el);
}

function confetti() {
  if (reduced()) return;
  for (let i = 0; i < 90; i++) {
    const bit = h("i", { className: `confetti l${i % 6}` });
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.setProperty("--drift", `${(Math.random() - 0.5) * 30}vw`);
    bit.style.setProperty("--spin", `${(Math.random() - 0.5) * 1440}deg`);
    bit.style.animationDelay = `${Math.random() * 0.4}s`;
    bit.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
    bit.addEventListener("animationend", () => bit.remove());
    floats.append(bit);
  }
}

let laserHide: ReturnType<typeof setTimeout>;
function showLaser(x: number | null, y: number | null) {
  const slide = app.querySelector(".slide");
  if (x === null || y === null || !slide) return void (laser.hidden = true);
  const r = slide.getBoundingClientRect();
  laser.hidden = false;
  laser.style.transform = `translate(${r.left + x * r.width}px, ${r.top + y * r.height}px)`;
  clearTimeout(laserHide);
  laserHide = setTimeout(() => (laser.hidden = true), 2000);
}

let lastPointer = 0;
document.addEventListener("mousemove", (e) => {
  if (!laserOn || !drives) return;
  const r = app.querySelector(".slide")?.getBoundingClientRect();
  if (!r) return;
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
  showLaser(inside ? x : null, inside ? y : null);
  const now = performance.now();
  if (now - lastPointer < 40) return; // ~25 updates a second is smooth enough and cheap for 200 viewers
  lastPointer = now;
  send(inside ? { t: "pointer", x, y } : { t: "pointer", x: null, y: null });
});

// ---------- socket ----------

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?deck=${slug}`);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === "reload") return location.reload();
    if (m.t === "react") return float(m.emoji);
    if (m.t === "confetti") return confetti();
    if (m.t === "pointer") return showLaser(m.x, m.y);
    live = { slide: m.slide, step: m.step };
    results = m.results;
    online = m.online;
    liveSince = performance.now() - m.elapsed;
    if (drives || following) view = live;
    render();
  };
  socket.onclose = () => setTimeout(connect, 1000);
}

// ---------- slide ----------

/** Draws a slide into `host`. Without a ctx it is a still: no answers, clocks at zero. */
function paint(host: HTMLElement, slide: Slide, ctx: Ctx): Mounted | undefined {
  host.innerHTML = `<article class="slide">${slide.html}<div class="widget"></div></article>`;
  host.querySelectorAll("[data-step]").forEach((marker, i) => {
    const target = marker.closest<HTMLElement>("li, p, blockquote, h1, h2, h3, td") ?? marker.parentElement!;
    target.classList.add("frag");
    target.dataset.n = String(i + 1);
    target.dataset.anim = marker.getAttribute("data-step") || "up";
    marker.remove();
  });
  if (!slide.widget) return;
  return widgets[slide.widget.type]?.mount(host.querySelector<HTMLElement>(".widget")!, slide.widget.cfg, ctx);
}

function buildSlide(slide: Slide) {
  mounted?.destroy?.();
  openedAt = performance.now();
  notes.innerHTML = slide.notes ?? "<p>No notes for this slide.</p>";
  const n = view.slide;
  mounted = paint(app, slide, {
    slide: n,
    presenter,
    result: () => results[n],
    mine: () => mine.get(n),
    answer(value) {
      mine.set(n, value);
      send({ t: "answer", slide: n, value });
      render();
    },
    since: () => performance.now() - (!preview && view.slide === live.slide ? liveSince : openedAt),
  });
}

/** Canvas thumbnails: every step revealed, live poll results, no input. */
function paintThumb(host: HTMLElement, slide: Slide) {
  const i = deck.indexOf(slide);
  const m = paint(host, slide, { slide: i, presenter: false, result: () => results[i], mine: () => undefined, answer() {}, since: () => 0 });
  host.querySelectorAll(".frag").forEach((f) => f.classList.add("on"));
  m?.update(slide.steps - slide.frags);
  return m;
}

function toggleCanvas() {
  if (canvas) {
    canvas.destroy();
    canvas = undefined;
    return render();
  }
  canvas = openCanvas({
    deck,
    titles,
    current: view.slide,
    paint: paintThumb,
    pick(i) {
      toggleCanvas();
      if (preview) parent.postMessage({ pick: i }, location.origin); // move the editor's cursor to this slide
      go({ slide: i, step: 0 });
    },
    close: toggleCanvas,
  });
  render();
}

// ---------- chrome ----------

const iconBtn = (text: string, label: string, onclick: () => void, pressed?: boolean) =>
  h("button", { type: "button", className: "icon", textContent: text, title: label, ariaLabel: label, onclick, ...(pressed === undefined ? {} : { ariaPressed: String(pressed) }) });
const textBtn = (text: string, title: string, onclick: () => void, pressed?: boolean) =>
  h("button", { type: "button", textContent: text, title, onclick, ...(pressed === undefined ? {} : { ariaPressed: String(pressed) }) });

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}
const toggle = (o: Exclude<Overlay, null>) => {
  overlay = overlay === o ? null : o;
  render();
};

function updateHud() {
  const counter = h("span", { className: "counter" }, `${view.slide + 1} / ${deck.length}`);
  if (preview) return hud.replaceChildren(counter, iconBtn("▦", "All slides (O)", toggleCanvas));

  const left = h("div", { className: "group" },
    ...REACTIONS.map((emoji) =>
      h("button", { type: "button", className: "react", textContent: emoji, ariaLabel: `React ${emoji}`, onclick: () => send({ t: "react", emoji }) })));

  const right = h("div", { className: "group" });
  if (!presenter && !following) {
    right.append(h("button", { type: "button", className: "live", textContent: "Back to live", onclick: () => { following = true; view = live; render(); } }));
  }
  right.append(
    iconBtn("‹", "Previous", () => go(prev(view))),
    counter,
    iconBtn("›", "Next", () => go(next(view))),
    ...(at(deck[view.slide]!.col, deck[view.slide]!.row + 1) >= 0 ? [iconBtn("⌄", "Slide below (↓)", () => go(move(view, "down")))] : []),
    h("span", { className: "online" }, `${online} watching`),
    iconBtn("▦", "All slides (O)", toggleCanvas),
    themeButton(),
    iconBtn("⛶", "Fullscreen (F)", toggleFullscreen),
    iconBtn("?", "Keyboard shortcuts (?)", () => toggle("help")),
  );
  if (presenter) {
    right.append(
      textBtn("Notes", "Speaker notes (N)", () => { showNotes = !showNotes; render(); }, showNotes),
      textBtn("Laser", "Laser pointer (L)", toggleLaser, laserOn),
      textBtn("Join QR", "Show a QR code for joining (Q)", () => toggle("qr"), overlay === "qr"),
      h("a", { href: `/d/${slug}/edit` }, "Edit"),
      h("a", { href: "/" }, "Decks"),
    );
  } else {
    right.append(textBtn("Presenter login", "Log in to present", login));
  }
  hud.replaceChildren(left, right);
}

function toggleLaser() {
  laserOn = !laserOn;
  document.body.classList.toggle("lasering", laserOn);
  if (!laserOn) {
    send({ t: "pointer", x: null, y: null });
    laser.hidden = true;
  }
  render();
}

function renderOverlay() {
  if (overlay === shownOverlay) return;
  shownOverlay = overlay;
  overlayEl.hidden = overlay === null;
  if (overlay === null) return overlayEl.replaceChildren();
  const close = h("button", { type: "button", className: "close", ariaLabel: "Close", onclick: () => toggle(overlay!) }, "×");

  if (overlay === "qr") {
    const url = `${location.origin}/d/${slug}`;
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    const code = h("div", { className: "qr" });
    code.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); // generated locally from our own URL
    overlayEl.replaceChildren(h("div", { className: "panel join" }, close, h("h2", {}, "Join on your phone"), code, h("p", { className: "url" }, url)));
  } else {
    const keys: [string, string][] = [
      ["Space", "Next, in order"], ["← →", "Previous or next column"], ["↑ ↓", "Up or down a column"], ["O", "All slides on a canvas"], ["F", "Fullscreen"], ["T", "Light or dark theme"], ["?", "This list"], ["Esc", "Close"],
      ...(presenter ? ([["N", "Speaker notes"], ["L", "Laser pointer"], ["C", "Confetti for everyone"], ["Q", "Join QR code"]] as [string, string][]) : []),
    ];
    overlayEl.replaceChildren(h("div", { className: "panel" }, close, h("h2", {}, "Keyboard shortcuts"),
      h("dl", { className: "keys" }, ...keys.flatMap(([k, d]) => [h("dt", {}, h("kbd", {}, k)), h("dd", {}, d)]))));
  }
}

async function login() {
  const password = prompt("Presenter password");
  if (!password) return;
  const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password }) });
  if (res.ok) location.reload();
  else alert("That password is not right. Ask the person running the workshop.");
}

function render() {
  const slide = deck[view.slide]!;
  if (shown.slide !== view.slide) buildSlide(slide);
  app.querySelectorAll<HTMLElement>(".frag").forEach((f) => f.classList.toggle("on", Number(f.dataset.n) <= view.step));
  mounted?.update(Math.max(0, view.step - slide.frags));
  progress.style.transform = `scaleX(${(view.slide + 1) / deck.length})`;
  notes.hidden = !(presenter && showNotes && !preview);
  if (preview) history.replaceState(null, "", `#${view.slide}.${view.step}.${canvas ? 1 : 0}`); // survives the reload after each save
  canvas?.setCurrent(view.slide);
  updateHud();
  if (!preview) renderOverlay();
  shown = view;
}

document.addEventListener("keydown", (e) => {
  if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (["pagedown", " "].includes(k)) go(next(view));
  else if (k === "pageup") go(prev(view));
  else if (k.startsWith("arrow")) go(move(view, k.slice(5) as "left" | "right" | "up" | "down"));
  else if (k === "escape" && canvas) toggleCanvas();
  else if (k === "escape" && overlay) toggle(overlay);
  else if (k === "enter" && canvas) toggleCanvas();
  else if (k === "o") toggleCanvas();
  else if (k === "?") toggle("help");
  else if (k === "f") toggleFullscreen();
  else if (k === "t") toggleTheme();
  else if (k === "n" && presenter) { showNotes = !showNotes; render(); }
  else if (k === "l" && drives) toggleLaser();
  else if (k === "c" && drives) send({ t: "confetti" });
  else if (k === "q" && presenter) toggle("qr");
  else return;
  e.preventDefault();
});

// Hide the bar while the mouse rests, so the projector shows only the slide.
let idle: ReturnType<typeof setTimeout>;
document.addEventListener("mousemove", () => {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.add("idle"), 2500);
});

// The editor tells its preview which slide the cursor is on.
if (preview) {
  addEventListener("message", (e: MessageEvent) => {
    if (e.origin !== location.origin) return;
    if (e.data?.canvas) return toggleCanvas();
    const s = e.data?.slide;
    if (!Number.isInteger(s) || !deck[s] || s === view.slide) return;
    view = { slide: s, step: deck[s]!.steps };
    render();
  });
}

document.title = titles[0] ?? slug;
if (!preview) connect();
render();
if (preview && hc === 1) toggleCanvas();
