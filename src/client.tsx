import qrcode from "qrcode-generator";
import { widgets } from "../widgets";
import { type Ctx, h, type Mounted } from "../widgets/types";
import { openCanvas } from "./canvas";
import type { Slide } from "./deck";
import { Chrome, type Overlay, Remote } from "./ui/Chrome";
import { mount } from "./ui/mui";

type Pos = { slide: number; step: number };

const slug = location.pathname.split("/")[2]!;
const preview = new URLSearchParams(location.search).has("preview");
const remote = new URLSearchParams(location.search).has("remote");
const deck: Slide[] = await (await fetch(`/d/${slug}/deck.json`)).json();
const { role }: { role: "presenter" | "viewer" } = await (await fetch("/me")).json();
const presenter = role === "presenter";
const drives = presenter && !preview;
const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const app = $("#app");
const floats = $("#floats");
const laser = document.body.appendChild(h("div", { id: "laser", hidden: true }));
const chrome = mount($("#chrome"));
const qrSvg = (() => {
  const qr = qrcode(0, "M");
  qr.addData(`${location.origin}/d/${slug}`);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
})();
const titles = deck.map(
  (s, i) =>
    new DOMParser().parseFromString(s.html, "text/html").querySelector("h1, h2")?.textContent ?? `Slide ${i + 1}`,
);

const [hs, ht, hc] = location.hash.slice(1).split(".").map(Number);
let live: Pos = { slide: 0, step: 0 };
let view: Pos = preview && deck[hs ?? -1] ? { slide: hs!, step: Math.min(ht || 0, deck[hs!]!.steps) } : live;
let following = true;
let online = 0;
let showNotes = false;
let laserOn = false;
let overlay: Overlay = null;
let notesHtml = "";
let results: Record<number, unknown> = {};
const mine = new Map<number, unknown>();
let liveSince = performance.now();
let openedAt = performance.now();
let shown: Pos = { slide: -1, step: -1 };
let mounted: Mounted | undefined;
let socket: WebSocket | undefined;
let synced = false;
let canvas: ReturnType<typeof openCanvas> | undefined;

const send = (msg: object) => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify(msg));

const at = (col: number, row: number) => deck.findIndex((s) => s.col === col && s.row === row);

function move(p: Pos, dir: "up" | "down"): Pos {
  const s = deck[p.slide]!;
  const forward = dir === "down";
  if (forward && p.step < s.steps) return { ...p, step: p.step + 1 };
  if (!forward && p.step > 0) return { ...p, step: p.step - 1 };
  const i = at(s.col, s.row + (forward ? 1 : -1));
  if (i < 0) return p;
  return { slide: i, step: forward ? 0 : deck[i]!.steps };
}

const next = (p: Pos): Pos =>
  p.step < deck[p.slide]!.steps
    ? { ...p, step: p.step + 1 }
    : p.slide < deck.length - 1
      ? { slide: p.slide + 1, step: 0 }
      : p;
const prev = (p: Pos): Pos =>
  p.step > 0 ? { ...p, step: p.step - 1 } : p.slide > 0 ? { slide: p.slide - 1, step: deck[p.slide - 1]!.steps } : p;

function go(to: Pos) {
  if (drives) return void send({ t: "nav", ...to });
  following = false;
  view = to;
  render();
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function float(emoji: string) {
  if (floats.childElementCount > 40) return;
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
  if (x === null || y === null || !slide) {
    laser.hidden = true;
    return;
  }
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
  if (now - lastPointer < 40) return;
  lastPointer = now;
  send(inside ? { t: "pointer", x, y } : { t: "pointer", x: null, y: null });
});

function connect() {
  socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?deck=${slug}`);
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === "reload") return location.reload();
    if (remote && m.t !== "state") return;
    if (m.t === "react") return float(m.emoji);
    if (m.t === "confetti") return confetti();
    if (m.t === "pointer") return showLaser(m.x, m.y);
    synced = true;
    live = { slide: m.slide, step: m.step };
    results = m.results;
    online = m.online;
    liveSince = performance.now() - m.elapsed;
    if (drives || following) view = live;
    render();
  };
  socket.onclose = () => setTimeout(connect, 1000);
}

function paint(host: HTMLElement, slide: Slide, ctx: Ctx): Mounted | undefined {
  host.innerHTML = `<article class="slide">${slide.html}<div class="widget"></div></article>`;
  host.dataset.tint = String(slide.col % 4);
  host.toggleAttribute("data-cover", slide.col === 0 && slide.row === 0);
  host.querySelectorAll("[data-step]").forEach((marker, i) => {
    const target = marker.closest<HTMLElement>("li, p, blockquote, h1, h2, h3, td") ?? marker.parentElement!;
    target.classList.add("frag");
    target.dataset.n = String(i + 1);
    target.dataset.anim = marker.getAttribute("data-step") || "up";
    marker.remove();
    // Highlight and strike paint an inline span, so they follow the words and not the block's full width.
    if (target.dataset.anim === "mark" || target.dataset.anim === "strike")
      target.append(h("span", { className: "ink" }, ...target.childNodes));
  });
  if (!slide.widget) return;
  return widgets[slide.widget.type]?.mount(host.querySelector<HTMLElement>(".widget")!, slide.widget.cfg, ctx);
}

function buildSlide(slide: Slide) {
  mounted?.destroy?.();
  openedAt = performance.now();
  notesHtml = slide.notes ?? "<p>No notes for this slide.</p>";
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
  // Warm the cache for the next slide's images so the presenter's next move shows instantly.
  for (const [, src] of deck[n + 1]?.html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g) ?? []) new Image().src = src!;
}

function paintThumb(host: HTMLElement, slide: Slide) {
  const i = deck.indexOf(slide);
  const m = paint(host, slide, {
    slide: i,
    presenter: false,
    result: () => results[i],
    mine: () => undefined,
    answer() {},
    since: () => 0,
  });
  for (const f of host.querySelectorAll(".frag")) f.classList.add("on");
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
      if (preview) parent.postMessage({ pick: i }, location.origin);
      go({ slide: i, step: 0 });
    },
    close: toggleCanvas,
  });
  render();
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}
document.addEventListener("fullscreenchange", () => render());

const toggle = (o: Exclude<Overlay, null>) => {
  overlay = overlay === o ? null : o;
  render();
};

function toggleLaser() {
  laserOn = !laserOn;
  document.body.classList.toggle("lasering", laserOn);
  if (!laserOn) {
    send({ t: "pointer", x: null, y: null });
    laser.hidden = true;
  }
  render();
}

function drawChrome() {
  const s = deck[view.slide]!;
  chrome(
    <Chrome
      s={{
        preview,
        presenter,
        slug,
        slide: view.slide,
        total: deck.length,
        following,
        online,
        overlay,
        qrSvg,
        hasBelow: at(s.col, s.row + 1) >= 0,
        notes: presenter && showNotes ? notesHtml : null,
        laser: laserOn,
      }}
      a={{
        prev: () => go(prev(view)),
        next: () => go(next(view)),
        down: () => go(move(view, "down")),
        backToLive: () => {
          following = true;
          view = live;
          render();
        },
        canvas: toggleCanvas,
        fullscreen: toggleFullscreen,
        toggle,
        close: () => {
          overlay = null;
          render();
        },
        notes: () => {
          showNotes = !showNotes;
          render();
        },
        laser: toggleLaser,
        react: (emoji) => send({ t: "react", emoji }),
      }}
    />,
  );
}

function render() {
  if (remote) {
    const tap = (to: Pos) => {
      navigator.vibrate?.(15);
      go(to);
    };
    return chrome(
      <Remote presenter={drives} ready={synced} prev={() => tap(prev(view))} next={() => tap(next(view))} />,
    );
  }
  const slide = deck[view.slide]!;
  if (shown.slide !== view.slide) buildSlide(slide);
  for (const f of app.querySelectorAll<HTMLElement>(".frag"))
    f.classList.toggle("on", Number(f.dataset.n) <= view.step);
  mounted?.update(Math.max(0, view.step - slide.frags));
  if (preview) history.replaceState(null, "", `#${view.slide}.${view.step}.${canvas ? 1 : 0}`);
  canvas?.setCurrent(view.slide);
  drawChrome();
  shown = view;
}

document.addEventListener("keydown", (e) => {
  if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  // A held key auto-repeats ~30 times a second and would race through slides.
  if (e.repeat && ["pagedown", "pageup", " ", "arrowright", "arrowleft", "arrowup", "arrowdown"].includes(k))
    return e.preventDefault();
  // → and ← walk every slide like Space (and clickers): jumping columns would skip the slides stacked below.
  if (["pagedown", " ", "arrowright"].includes(k)) go(next(view));
  else if (["pageup", "arrowleft"].includes(k)) go(prev(view));
  else if (k === "arrowup" || k === "arrowdown") go(move(view, k.slice(5) as "up" | "down"));
  else if (k === "escape" && canvas) toggleCanvas();
  else if (k === "escape" && overlay) toggle(overlay);
  else if (k === "enter" && canvas) toggleCanvas();
  else if (k === "o") toggleCanvas();
  else if (k === "?") toggle("help");
  else if (k === "f") toggleFullscreen();
  else if (k === "n" && presenter) {
    showNotes = !showNotes;
    render();
  } else if (k === "l" && drives) toggleLaser();
  else if (k === "c" && drives) send({ t: "confetti" });
  else if (k === "q" && presenter) toggle("qr");
  else return;
  e.preventDefault();
});

let touchStart: { x: number; y: number } | undefined;
app.addEventListener("touchstart", (e) => (touchStart = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY }), {
  passive: true,
});
app.addEventListener("touchend", (e) => {
  if (!touchStart) return;
  const dx = e.changedTouches[0]!.clientX - touchStart.x;
  const dy = e.changedTouches[0]!.clientY - touchStart.y;
  touchStart = undefined;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  go(dx < 0 ? next(view) : prev(view));
});

let idle: ReturnType<typeof setTimeout>;
document.addEventListener("mousemove", () => {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  idle = setTimeout(() => document.body.classList.add("idle"), 2500);
});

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

// The remote lives in a pocket on stage: keep its screen awake (best effort; a refusal is harmless).
if (remote && drives) {
  const awake = () => navigator.wakeLock?.request("screen").catch(() => {});
  awake();
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && awake());
}

document.title = remote ? `Remote · ${titles[0] ?? slug}` : (titles[0] ?? slug);
if (!preview) connect();
render();
if (preview && hc === 1) toggleCanvas();
