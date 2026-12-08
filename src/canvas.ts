import type { Slide } from "./deck";
import { h, type Mounted } from "../widgets/types";

type Options = {
  deck: Slide[];
  titles: string[];
  current: number;
  /** Draw one slide, fully stepped, into a host the size of the screen. */
  paint: (host: HTMLElement, slide: Slide) => Mounted | undefined;
  pick: (index: number) => void;
  close: () => void;
};

const TILE = 420;
const GAP = 56;

/**
 * All slides as live thumbnails on a board: drag to pan, wheel or pinch to zoom, click to open.
 * Thumbnails are real slides rendered at screen size and scaled down, so they match what the room sees.
 */
export function openCanvas(o: Options) {
  const tileH = TILE * (innerHeight / innerWidth);
  const scale = TILE / innerWidth;
  const board = h("div", { className: "board" });
  const tiles: HTMLElement[] = [];
  const mounted: (Mounted | undefined)[] = [];

  o.deck.forEach((slide, i) => {
    const page = h("div", { className: "thumb-page", inert: true });
    page.style.transform = `scale(${scale})`;
    const tile = h("div", { role: "button", tabIndex: 0, className: "tile", ariaLabel: `Open slide ${i + 1}: ${o.titles[i]}` },
      h("div", { className: "thumb" }, page),
      h("span", { className: "tile-label" }, h("b", {}, String(i + 1)), o.titles[i]!));
    tile.dataset.i = String(i);
    tile.style.left = `${slide.col * (TILE + GAP)}px`;
    tile.style.top = `${slide.row * (tileH + GAP + 30)}px`;
    tile.style.width = `${TILE}px`;
    tile.querySelector<HTMLElement>(".thumb")!.style.height = `${tileH}px`;
    board.append(tile);
    tiles.push(tile);
    mounted.push(o.paint(page, slide));
  });

  const cols = Math.max(...o.deck.map((s) => s.col)) + 1;
  const rows = Math.max(...o.deck.map((s) => s.row)) + 1;
  const boardW = cols * (TILE + GAP) - GAP;
  const boardH = rows * (tileH + GAP + 30) - GAP;

  const root = h("div", { id: "canvas", role: "dialog", ariaLabel: "All slides" },
    board,
    h("div", { className: "canvas-bar" },
      h("span", { className: "canvas-hint" }, "Drag to move, scroll or pinch to zoom, click a slide to open it"),
      h("button", { type: "button", onclick: () => fit() }, "Fit"),
      h("button", { type: "button", className: "primary", onclick: () => o.close() }, "Close")));
  document.body.append(root);

  let x = 0;
  let y = 0;
  let z = 1;
  const apply = () => (board.style.transform = `translate(${x}px, ${y}px) scale(${z})`);
  const zoomAt = (cx: number, cy: number, next: number) => {
    next = Math.min(2.5, Math.max(0.08, next));
    x = cx - ((cx - x) * next) / z;
    y = cy - ((cy - y) * next) / z;
    z = next;
    apply();
  };
  function fit() {
    z = Math.min((innerWidth - 80) / boardW, (innerHeight - 140) / boardH, 1.2);
    x = (innerWidth - boardW * z) / 2;
    y = (innerHeight - 60 - boardH * z) / 2;
    apply();
  }

  root.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); // ctrl+wheel is a trackpad pinch
  }, { passive: false });

  // One pointer pans; two pointers pinch-zoom. A press that barely moves is a click.
  const pointers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let pinch = 0;
  root.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest(".canvas-bar")) return;
    root.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    pinch = 0;
  });
  root.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (z * dist) / pinch);
      pinch = dist;
      return;
    }
    x += dx;
    y += dy;
    apply();
  });
  const release = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    pinch = 0;
    if (moved > 6 || pointers.size) return;
    const tile = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".tile");
    if (tile) o.pick(Number(tile.dataset.i));
  };
  root.addEventListener("pointerup", release);
  root.addEventListener("pointercancel", (e) => pointers.delete(e.pointerId));
  // Keyboard users: Enter/Space on a focused tile opens it (pointer clicks are handled above).
  root.addEventListener("keydown", (e) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>(".tile");
    if (tile && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      e.stopPropagation();
      o.pick(Number(tile.dataset.i));
    }
  });

  function setCurrent(i: number) {
    tiles.forEach((t, j) => t.classList.toggle("current", i === j));
    const t = tiles[i]!;
    const r = t.getBoundingClientRect();
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight - 60) {
      x += innerWidth / 2 - (r.left + r.width / 2);
      y += (innerHeight - 60) / 2 - (r.top + r.height / 2);
      apply();
    }
  }

  fit();
  setCurrent(o.current);
  tiles[o.current]!.focus({ preventScroll: true });

  return {
    setCurrent,
    destroy() {
      mounted.forEach((m) => m?.destroy?.());
      root.remove();
    },
  };
}
