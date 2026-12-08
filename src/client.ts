import type { Slide } from "./deck";
import { REACTIONS } from "./shared";
import { themeButton, toggleTheme } from "./theme";
import { widgets } from "../widgets";

type Pos = { slide: number; step: number };

const slug = location.pathname.split("/")[2]!;
// ?preview is the editor's iframe: local navigation only, no socket, position kept in the hash.
const preview = new URLSearchParams(location.search).has("preview");
const deck: Slide[] = await (await fetch(`/d/${slug}/deck.json`)).json();
const { role }: { role: "presenter" | "viewer" } = await (await fetch("/me")).json();
const drives = role === "presenter" && !preview;
const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const app = $("#app");
const hud = $("#hud");
const progress = $("#progress");
const notes = $("#notes");
const floats = $("#floats");

const [hs, ht] = location.hash.slice(1).split(".").map(Number);
let live: Pos = { slide: 0, step: 0 };
let view: Pos = preview && deck[hs ?? -1] ? { slide: hs!, step: Math.min(ht || 0, deck[hs!]!.steps) } : live;
let following = true;
let online = 0;
let showNotes = false;
let counts: Record<number, number[]> = {};
const myVotes = new Map<number, number>();
let shown: Pos = { slide: -1, step: -1 };
let mounted: { update(step: number): void } | undefined;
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

function float(emoji: string) {
  if (floats.childElementCount > 40) return; // a burst of reactions should not flood the DOM
  const el = Object.assign(document.createElement("span"), { textContent: emoji, className: "float" });
  el.style.left = `${70 + Math.random() * 25}%`;
  el.addEventListener("animationend", () => el.remove());
  floats.append(el);
}

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?deck=${slug}`);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === "reload") return location.reload();
    if (m.t === "react") return float(m.emoji);
    live = { slide: m.slide, step: m.step };
    counts = m.counts;
    online = m.online;
    if (drives || following) view = live;
    render();
  };
  socket.onclose = () => setTimeout(connect, 1000);
}

function buildSlide(slide: Slide) {
  app.innerHTML = `<article class="slide">${slide.html}<div id="widget"></div></article>`;
  app.querySelectorAll("[data-step]").forEach((marker, i) => {
    const target = marker.closest<HTMLElement>("li, p, blockquote, h1, h2, h3") ?? marker.parentElement!;
    target.classList.add("frag");
    target.dataset.n = String(i + 1);
    marker.remove();
  });
  notes.innerHTML = slide.notes ?? "<p>No notes for this slide.</p>";
  mounted = undefined;
  if (!slide.widget) return;
  const n = view.slide;
  mounted = widgets[slide.widget.type]?.mount($("#widget"), slide.widget.cfg, {
    slide: n,
    presenter: role === "presenter",
    counts: () => counts[n],
    myVote: () => myVotes.get(n),
    vote(option) {
      myVotes.set(n, option);
      send({ t: "vote", slide: n, option });
      render();
    },
  });
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const iconBtn = (text: string, label: string, onclick: () => void) =>
  el("button", { type: "button", className: "icon", textContent: text, title: label, ariaLabel: label, onclick });

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

function updateHud() {
  const counter = el("span", { className: "counter" }, `${view.slide + 1} / ${deck.length}`);
  if (preview) return hud.replaceChildren(counter);

  const left = el("div", { className: "group" },
    ...REACTIONS.map((emoji) =>
      el("button", { type: "button", className: "react", textContent: emoji, ariaLabel: `React ${emoji}`, onclick: () => send({ t: "react", emoji }) }),
    ),
  );

  const right = el("div", { className: "group" });
  if (role === "viewer" && !following) {
    right.append(el("button", { type: "button", className: "live", textContent: "Back to live", onclick: () => { following = true; view = live; render(); } }));
  }
  right.append(
    iconBtn("‹", "Previous", () => go(prev(view))),
    counter,
    iconBtn("›", "Next", () => go(next(view))),
    el("span", { className: "online" }, `${online} watching`),
    themeButton(),
    iconBtn("⛶", "Fullscreen (F)", toggleFullscreen),
  );
  if (role === "presenter") {
    right.append(
      el("button", { type: "button", textContent: "Notes", ariaPressed: String(showNotes), title: "Speaker notes (N)", onclick: () => { showNotes = !showNotes; render(); } }),
      el("a", { href: `/d/${slug}/edit`, textContent: "Edit" }),
      el("a", { href: "/", textContent: "Decks" }),
    );
  } else {
    right.append(el("button", { type: "button", textContent: "Presenter login", onclick: login }));
  }
  hud.replaceChildren(left, right);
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
  notes.hidden = !(role === "presenter" && showNotes && !preview);
  if (preview) history.replaceState(null, "", `#${view.slide}.${view.step}`);
  updateHud();
  shown = view;
}

document.addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
  if (["ArrowRight", "PageDown", " "].includes(e.key)) go(next(view));
  else if (["ArrowLeft", "PageUp"].includes(e.key)) go(prev(view));
  else if (e.key === "f") toggleFullscreen();
  else if (e.key === "t") toggleTheme();
  else if (e.key === "n" && role === "presenter") { showNotes = !showNotes; render(); }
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

document.title = new DOMParser().parseFromString(deck[0]!.html, "text/html").querySelector("h1")?.textContent ?? slug;
if (!preview) connect();
render();
