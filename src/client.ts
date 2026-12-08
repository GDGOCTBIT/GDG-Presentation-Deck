import type { Slide } from "./deck";
import { apply, stateAt, type State } from "./gitmodel";
import { renderGraph } from "./gitrender";

type Pos = { slide: number; step: number };

const deck: Slide[] = await (await fetch("/deck.json")).json();
const { role }: { role: "presenter" | "viewer" } = await (await fetch("/me")).json();
const app = document.querySelector<HTMLElement>("#app")!;
const hud = document.querySelector<HTMLElement>("#hud")!;

let live: Pos = { slide: 0, step: 0 };
let view: Pos = live;
let following = true;
let counts: Record<number, number[]> = {};
const myVotes = new Map<number, number>();
let sandbox: State | null = null;
let shown: Pos = { slide: -1, step: -1 };
let socket: WebSocket;

const next = (p: Pos): Pos =>
  p.step < deck[p.slide]!.steps ? { ...p, step: p.step + 1 }
  : p.slide < deck.length - 1 ? { slide: p.slide + 1, step: 0 }
  : p;
const prev = (p: Pos): Pos =>
  p.step > 0 ? { ...p, step: p.step - 1 }
  : p.slide > 0 ? { slide: p.slide - 1, step: deck[p.slide - 1]!.steps }
  : p;

function go(to: Pos) {
  if (role === "presenter") return socket.send(JSON.stringify({ t: "nav", ...to }));
  following = false; // viewers who navigate leave the live feed until they press "Back to live"
  view = to;
  render();
}

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    live = { slide: m.slide, step: m.step };
    counts = m.counts;
    if (role === "presenter" || following) view = live;
    render();
  };
  socket.onclose = () => setTimeout(connect, 1000);
}

function buildSlide(slide: Slide) {
  const w = slide.widget;
  app.innerHTML = `<article class="slide">${slide.html}<div id="widget"></div></article>`;
  const host = app.querySelector<HTMLElement>("#widget")!;
  if (w?.type === "git-graph") {
    host.innerHTML = `<div class="graph"></div><code class="caption"></code>`;
    if (!w.sandbox) return;
    const form = document.createElement("form");
    form.className = "sandbox";
    form.innerHTML = `<input placeholder="try: commit · checkout -b x · merge x · rebase main" autocomplete="off">`;
    form.onsubmit = (e) => {
      e.preventDefault();
      const input = form.querySelector("input")!;
      const caption = host.querySelector(".caption")!;
      try {
        sandbox = apply(sandbox ?? stateAt(w.commands, view.step), input.value);
        caption.textContent = `$ git ${input.value.replace(/^git\s+/, "")}`;
        caption.classList.remove("err");
        renderGraph(host.querySelector(".graph")!, sandbox);
        input.value = "";
      } catch (err) {
        caption.textContent = (err as Error).message; // user typed it, so show why it failed
        caption.classList.add("err");
      }
    };
    host.append(form);
  } else if (w?.type === "poll") {
    host.innerHTML = `<div class="opts"></div>`;
    host.querySelector(".opts")!.addEventListener("click", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i === undefined) return;
      myVotes.set(view.slide, Number(i));
      socket.send(JSON.stringify({ t: "vote", slide: view.slide, option: Number(i) }));
      render();
    });
  }
}

function updateWidget(slide: Slide) {
  const w = slide.widget;
  const host = app.querySelector<HTMLElement>("#widget")!;
  if (w?.type === "git-graph") {
    if (view.step !== shown.step) sandbox = null;
    renderGraph(host.querySelector(".graph")!, sandbox ?? stateAt(w.commands, view.step));
    if (!sandbox) {
      const caption = host.querySelector(".caption")!;
      caption.classList.remove("err");
      caption.textContent = view.step ? `$ git ${w.commands[view.step - 1]}` : "";
    }
  } else if (w?.type === "poll") {
    const c = counts[view.slide] ?? w.options.map(() => 0);
    const total = c.reduce((a, b) => a + b, 0);
    const mine = myVotes.get(view.slide);
    const reveal = mine !== undefined || role === "presenter";
    host.querySelector(".opts")!.replaceChildren(
      ...w.options.map((label, i) => {
        const b = document.createElement("button");
        b.dataset.i = String(i);
        b.className = `opt${mine === i ? " mine" : ""}${reveal && i === w.answer ? " right" : ""}`;
        const bar = document.createElement("span");
        bar.className = "bar";
        bar.style.width = `${reveal && total ? (c[i]! / total) * 100 : 0}%`;
        const text = document.createElement("span");
        text.textContent = label;
        b.append(bar, text);
        if (reveal) b.append(Object.assign(document.createElement("b"), { textContent: String(c[i]) }));
        return b;
      }),
    );
  }
}

function updateHud() {
  hud.replaceChildren();
  const add = (el: Node) => hud.append(el);
  const btn = (text: string, onclick: () => void, cls = "") =>
    Object.assign(document.createElement("button"), { textContent: text, onclick, className: cls });

  if (role === "viewer" && !following) {
    add(btn("● Back to live", () => { following = true; view = live; render(); }, "live"));
  }
  if (role === "viewer") {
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
  updateWidget(slide);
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

connect();
render();
