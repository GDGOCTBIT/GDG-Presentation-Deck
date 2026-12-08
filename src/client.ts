import qrcode from "qrcode-generator";
import type { Slide } from "./deck";
import { REACTIONS } from "./shared";
import { themeButton, toggleTheme } from "./theme";
import { widgets } from "../widgets";
import { h, type Mounted } from "../widgets/types";

type Pos = { slide: number; step: number };
type Overlay = "overview" | "qr" | "help" | null;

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

const [hs, ht] = location.hash.slice(1).split(".").map(Number);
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

const send = (msg: object) => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify(msg));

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

function buildSlide(slide: Slide) {
  mounted?.destroy?.();
  mounted = undefined;
  openedAt = performance.now();
  app.innerHTML = `<article class="slide">${slide.html}<div id="widget"></div></article>`;
  app.querySelectorAll("[data-step]").forEach((marker, i) => {
    const target = marker.closest<HTMLElement>("li, p, blockquote, h1, h2, h3, td") ?? marker.parentElement!;
    target.classList.add("frag");
    target.dataset.n = String(i + 1);
    target.dataset.anim = marker.getAttribute("data-step") || "up";
    marker.remove();
  });
  notes.innerHTML = slide.notes ?? "<p>No notes for this slide.</p>";
  if (!slide.widget) return;
  const n = view.slide;
  mounted = widgets[slide.widget.type]?.mount($("#widget"), slide.widget.cfg, {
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
  if (preview) return hud.replaceChildren(counter);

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
    h("span", { className: "online" }, `${online} watching`),
    iconBtn("▦", "All slides (O)", () => toggle("overview")),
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

  if (overlay === "overview") {
    const grid = h("ol", { className: "overview" },
      ...titles.map((title, i) =>
        h("li", {}, h("button", {
          type: "button",
          className: i === view.slide ? "current" : "",
          onclick: () => { overlay = null; go({ slide: i, step: 0 }); },
        }, h("span", { className: "n" }, String(i + 1)), title))));
    overlayEl.replaceChildren(h("div", { className: "panel wide" }, close, h("h2", {}, "All slides"), grid));
    grid.querySelector<HTMLElement>(".current")?.focus();
  } else if (overlay === "qr") {
    const url = `${location.origin}/d/${slug}`;
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    const code = h("div", { className: "qr" });
    code.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); // generated locally from our own URL
    overlayEl.replaceChildren(h("div", { className: "panel join" }, close, h("h2", {}, "Join on your phone"), code, h("p", { className: "url" }, url)));
  } else {
    const keys: [string, string][] = [
      ["→  Space", "Next step"], ["←", "Previous step"], ["O", "All slides"], ["F", "Fullscreen"], ["T", "Light or dark theme"], ["?", "This list"], ["Esc", "Close"],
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
  if (preview) history.replaceState(null, "", `#${view.slide}.${view.step}`);
  updateHud();
  if (!preview) renderOverlay();
  shown = view;
}

document.addEventListener("keydown", (e) => {
  if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (["arrowright", "pagedown", " "].includes(k)) go(next(view));
  else if (["arrowleft", "pageup"].includes(k)) go(prev(view));
  else if (k === "escape" && overlay) toggle(overlay);
  else if (k === "o") toggle("overview");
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
    const s = e.data?.slide;
    if (e.origin !== location.origin || !Number.isInteger(s) || !deck[s]) return;
    view = { slide: s, step: deck[s]!.steps };
    render();
  });
}

document.title = titles[0] ?? slug;
if (!preview) connect();
render();
