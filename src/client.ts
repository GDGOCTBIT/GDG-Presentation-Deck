import type { Slide } from "./deck";
import { widgets } from "../widgets";

type Pos = { slide: number; step: number };

const slug = location.pathname.split("/")[2]!;
// ?preview is the editor's iframe: local navigation only, no socket, position kept in the hash.
const preview = new URLSearchParams(location.search).has("preview");
const deck: Slide[] = await (await fetch(`/d/${slug}/deck.json`)).json();
const { role }: { role: "presenter" | "viewer" } = await (await fetch("/me")).json();
const drives = role === "presenter" && !preview;
const app = document.querySelector<HTMLElement>("#app")!;
const hud = document.querySelector<HTMLElement>("#hud")!;

const [hs, ht] = location.hash.slice(1).split(".").map(Number);
let live: Pos = { slide: 0, step: 0 };
let view: Pos = preview && deck[hs ?? -1] ? { slide: hs!, step: Math.min(ht || 0, deck[hs!]!.steps) } : live;
let following = true;
let counts: Record<number, number[]> = {};
const myVotes = new Map<number, number>();
let shown: Pos = { slide: -1, step: -1 };
let mounted: { update(step: number): void } | undefined;
let socket: WebSocket | undefined;

const next = (p: Pos): Pos =>
  p.step < deck[p.slide]!.steps ? { ...p, step: p.step + 1 }
  : p.slide < deck.length - 1 ? { slide: p.slide + 1, step: 0 }
  : p;
const prev = (p: Pos): Pos =>
  p.step > 0 ? { ...p, step: p.step - 1 }
  : p.slide > 0 ? { slide: p.slide - 1, step: deck[p.slide - 1]!.steps }
  : p;

function go(to: Pos) {
  if (drives) return socket?.send(JSON.stringify({ t: "nav", ...to }));
  following = false; // a viewer who navigates leaves the live feed until "Back to live"
  view = to;
  render();
}

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?deck=${slug}`);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === "reload") return location.reload();
    live = { slide: m.slide, step: m.step };
    counts = m.counts;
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
  mounted = undefined;
  if (!slide.widget) return;
  const n = view.slide;
  mounted = widgets[slide.widget.type]?.mount(app.querySelector<HTMLElement>("#widget")!, slide.widget.cfg, {
    slide: n,
    presenter: role === "presenter",
    counts: () => counts[n],
    myVote: () => myVotes.get(n),
    vote(option) {
      myVotes.set(n, option);
      socket?.send(JSON.stringify({ t: "vote", slide: n, option }));
      render();
    },
  });
}

function updateHud() {
  hud.replaceChildren();
  const add = (el: Node) => hud.append(el);
  const btn = (text: string, onclick: () => void, cls = "") =>
    Object.assign(document.createElement("button"), { textContent: text, onclick, className: cls });
  const link = (text: string, href: string) => Object.assign(document.createElement("a"), { textContent: text, href });

  if (preview) return add(document.createTextNode(`${view.slide + 1} / ${deck.length}`));
  if (role === "viewer" && !following) add(btn("● Back to live", () => { following = true; view = live; render(); }, "live"));
  if (role === "presenter") {
    add(link("Library", "/"));
    add(link("Edit", `/d/${slug}/edit`));
  } else {
    add(btn("Presenter login", async () => {
      const password = prompt("Presenter password");
      if (!password) return;
      const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password }) });
      if (res.ok) location.reload();
      else alert("Wrong password");
    }));
  }
  add(document.createTextNode(`${view.slide + 1} / ${deck.length}`));
}

function render() {
  const slide = deck[view.slide]!;
  if (shown.slide !== view.slide) buildSlide(slide);
  app.querySelectorAll<HTMLElement>(".frag").forEach((el) => el.classList.toggle("on", Number(el.dataset.n) <= view.step));
  mounted?.update(Math.max(0, view.step - slide.frags));
  if (preview) history.replaceState(null, "", `#${view.slide}.${view.step}`);
  updateHud();
  shown = view;
}

document.addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).tagName === "INPUT") return;
  if (["ArrowRight", "PageDown", " "].includes(e.key)) go(next(view));
  else if (["ArrowLeft", "PageUp"].includes(e.key)) go(prev(view));
  else return;
  e.preventDefault();
});

if (!preview) connect();
render();
