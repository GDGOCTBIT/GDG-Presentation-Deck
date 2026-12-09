import { tokens, type Widget } from "./types";

type Kind = "box" | "chip" | "circle" | "text" | "zone";
type Common = { id: string; label: string; color: number; shown: boolean; glow: boolean; dim: boolean };
type Item = Common & { kind: Kind; x: number; y: number; w: number; h: number };
type Arrow = Common & { from: string; to: string };
type State = { items: Record<string, Item>; arrows: Record<string, Arrow> };
type Cfg = { start: State; steps: string[][][] };

const W = 1000;
const H = 500;
const SIZE: Record<Kind, [number, number]> = {
  box: [200, 90],
  chip: [130, 46],
  circle: [110, 110],
  text: [320, 44],
  zone: [460, 220],
};
const COLOR: Record<Kind, number> = { box: 0, chip: 2, circle: 3, text: 0, zone: 5 };
const VERBS = new Set(["show", "hide", "move", "glow", "unglow", "dim", "undim", "pulse", "color", "label"]);

const num = (s: string | undefined, what: string) => {
  const n = Number(s);
  if (s === undefined || !Number.isFinite(n)) throw new Error(`scene: ${what} must be a number, got "${s ?? ""}"`);
  return n;
};
const lane = (s: string) => (/^l[0-5]$/.test(s) ? Number(s[1]) : undefined);

function applyOp(s: State, op: string[]) {
  const [verb, id, ...rest] = op;
  const target = s.items[id!] ?? s.arrows[id!];
  const ids = [id!, ...rest].map((i) => s.items[i] ?? s.arrows[i]).filter((t) => t !== undefined);
  switch (verb) {
    case "show":
      for (const t of ids) t.shown = true;
      break;
    case "hide":
      for (const t of ids) t.shown = false;
      break;
    case "glow":
      for (const t of ids) t.glow = true;
      break;
    case "unglow":
      for (const t of ids) t.glow = false;
      break;
    case "dim":
      for (const t of ids) t.dim = true;
      break;
    case "undim":
      for (const t of ids) t.dim = false;
      break;
    case "color":
      target!.color = lane(rest[0]!)!;
      break;
    case "label":
      target!.label = rest[0]!;
      break;
    case "move": {
      const item = s.items[id!]!;
      item.x = Number(rest[0]) * (W / 100);
      item.y = Number(rest[1]) * (H / 100);
      break;
    }
  }
}

export const stateAt = (cfg: Cfg, step: number) => {
  const s = structuredClone(cfg.start);
  for (const ops of cfg.steps.slice(0, step)) for (const op of ops) applyOp(s, op);
  return s;
};

export function parseScene(body: string): Cfg {
  const start: State = { items: {}, arrows: {} };
  const steps: string[][][] = [];
  const known = (id: string | undefined) => id !== undefined && (id in start.items || id in start.arrows);

  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;

    if (line.startsWith("step:")) {
      const ops = line
        .slice(5)
        .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((o) => tokens(o.trim()))
        .filter((o) => o.length);
      for (const [verb, id, ...rest] of ops) {
        if (!VERBS.has(verb!)) throw new Error(`scene: unknown action "${verb}" in: ${line}`);
        if (!known(id)) throw new Error(`scene: unknown id "${id ?? ""}" in: ${line}`);
        if (verb === "move") {
          if (!(id! in start.items)) throw new Error(`scene: only shapes can move, not "${id}"`);
          num(rest[0], "move x");
          num(rest[1], "move y");
        }
        if (verb === "color" && lane(rest[0] ?? "") === undefined)
          throw new Error(`scene: color takes l0-l5, got "${rest[0] ?? ""}"`);
        if (verb === "label" && rest[0] === undefined) throw new Error(`scene: label needs text in: ${line}`);
        for (const other of ["show", "hide", "glow", "unglow", "dim", "undim", "pulse"].includes(verb!) ? rest : []) {
          if (!known(other)) throw new Error(`scene: unknown id "${other}" in: ${line}`);
        }
      }
      steps.push(ops);
      continue;
    }

    const t = tokens(line);
    const [kind, id] = t;
    if (!id || known(id)) throw new Error(`scene: missing or repeated id in: ${line}`);
    const flags = { shown: !t.includes("hidden"), glow: false, dim: false };

    if (kind === "arrow") {
      const [, , from, to, label] = t;
      if (!(from! in start.items) || !(to! in start.items))
        throw new Error(`scene: arrow ends must be declared shapes: ${line}`);
      start.arrows[id] = {
        id,
        from: from!,
        to: to!,
        label: label === "hidden" ? "" : (label ?? ""),
        color: 0,
        ...flags,
      };
      continue;
    }
    if (!(kind! in SIZE)) throw new Error(`scene: unknown shape "${kind}" (use box, chip, circle, text, zone, arrow)`);
    const k = kind as Kind;
    const extra = t.slice(5);
    const sizes = extra.filter((x) => Number.isFinite(Number(x))).map(Number);
    const color = extra.map(lane).find((c) => c !== undefined) ?? COLOR[k];
    start.items[id] = {
      id,
      kind: k,
      label: t[2] ?? "",
      color,
      ...flags,
      x: num(t[3], `${id} x`) * (W / 100),
      y: num(t[4], `${id} y`) * (H / 100),
      w: sizes[0] !== undefined ? sizes[0] * (W / 100) : SIZE[k][0],
      h: sizes[1] !== undefined ? sizes[1] * (H / 100) : SIZE[k][1],
    };
  }
  if (!Object.keys(start.items).length) throw new Error("scene: declare at least one shape");
  return { start, steps };
}

const NS = "http://www.w3.org/2000/svg";
const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
type Geo = { x: number; y: number; w: number; h: number };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function edge(a: Geo, b: Geo, round: boolean) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const t = round ? a.w / 2 / len : Math.min(a.w / 2 / Math.abs(dx || 1e-9), a.h / 2 / Math.abs(dy || 1e-9));
  const gap = 10 / len;
  return { x: a.x + dx * Math.min(t + gap, 1), y: a.y + dy * Math.min(t + gap, 1) };
}

export const scene: Widget<Cfg> = {
  snippet: `\`\`\`scene
box wd "Working dir" 15 35
box stage "Staging" 50 35
box repo "Repository" 85 35
chip f "app.js" 15 75 hidden
arrow a1 wd stage "git add" hidden
arrow a2 stage repo "git commit" hidden
step: show f, pulse f
step: show a1, move f 50 75, glow stage
step: show a2, move f 85 75, unglow stage, glow repo
\`\`\`
`,
  parse: parseScene,
  steps: (cfg) => cfg.steps.length,

  mount(host, cfg) {
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "scene", role: "img" });
    const defs = svgEl("defs");
    const marker = svgEl("marker", {
      id: `head-${Math.random().toString(36).slice(2)}`,
      viewBox: "0 0 10 10",
      refX: 8,
      refY: 5,
      markerWidth: 7,
      markerHeight: 7,
      orient: "auto-start-reverse",
    });
    marker.append(svgEl("path", { d: "M0 0 L10 5 L0 10 z", class: "arrowhead" }));
    defs.append(marker);
    // Zones are backdrops (e.g. "GitHub", "Your laptop"), so they sit under arrows and shapes.
    const zoneLayer = svgEl("g");
    const arrowLayer = svgEl("g");
    const itemLayer = svgEl("g");
    svg.append(defs, zoneLayer, arrowLayer, itemLayer);
    host.replaceChildren(svg);

    const items = new Map<string, SVGGElement>();
    for (const it of Object.values(cfg.start.items)) {
      const g = svgEl("g", { class: `item ${it.kind}` });
      if (it.kind === "circle") g.append(svgEl("circle", { r: Math.min(it.w, it.h) / 2 }));
      else if (it.kind !== "text")
        g.append(
          svgEl("rect", {
            x: -it.w / 2,
            y: -it.h / 2,
            width: it.w,
            height: it.h,
            rx: it.kind === "chip" ? it.h / 2 : it.kind === "zone" ? 24 : 12,
          }),
        );
      g.append(
        it.kind === "zone"
          ? svgEl("text", { x: -it.w / 2 + 22, y: -it.h / 2 + 30 })
          : svgEl("text", { "text-anchor": "middle", "dominant-baseline": "central" }),
      );
      (it.kind === "zone" ? zoneLayer : itemLayer).append(g);
      items.set(it.id, g);
    }
    const arrows = new Map<string, { g: SVGGElement; path: SVGPathElement; tag: SVGGElement }>();
    for (const a of Object.values(cfg.start.arrows)) {
      const g = svgEl("g", { class: "arrow" });
      const path = svgEl("path", { "marker-end": `url(#${marker.id})` });
      const tag = svgEl("g", { class: "arrow-label" });
      tag.append(
        svgEl("rect", { height: 30, y: -15, rx: 6 }),
        svgEl("text", { "text-anchor": "middle", "dominant-baseline": "central" }),
      );
      g.append(path, tag);
      arrowLayer.append(g);
      arrows.set(a.id, { g, path, tag });
    }

    const cur = new Map<string, Geo>(
      Object.values(cfg.start.items).map((i) => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]),
    );
    let state = cfg.start;
    let last = -1;
    let frame = 0;

    const cls = (t: Common) => `l${t.color}${t.shown ? "" : " hidden"}${t.glow ? " glow" : ""}${t.dim ? " dim" : ""}`;

    function draw() {
      for (const [id, g] of items) {
        const c = cur.get(id)!;
        g.setAttribute("transform", `translate(${c.x} ${c.y})`);
      }
      for (const a of Object.values(state.arrows)) {
        const { path, tag } = arrows.get(a.id)!;
        const from = cur.get(a.from)!;
        const to = cur.get(a.to)!;
        const p = edge(from, to, state.items[a.from]!.kind === "circle");
        const q = edge(to, from, state.items[a.to]!.kind === "circle");
        path.setAttribute("d", `M${p.x} ${p.y} L${q.x} ${q.y}`);
        tag.setAttribute("transform", `translate(${(p.x + q.x) / 2} ${(p.y + q.y) / 2 - 26})`);
      }
    }

    function animate() {
      cancelAnimationFrame(frame);
      const from = new Map([...cur].map(([id, g]) => [id, { ...g }]));
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = reduce ? 1 : Math.min((now - t0) / 650, 1);
        const k = ease(t);
        for (const it of Object.values(state.items)) {
          const a = from.get(it.id)!;
          cur.set(it.id, { x: a.x + (it.x - a.x) * k, y: a.y + (it.y - a.y) * k, w: it.w, h: it.h });
        }
        draw();
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }

    return {
      update(step) {
        if (step === last) return;
        state = stateAt(cfg, step);
        for (const it of Object.values(state.items)) {
          const g = items.get(it.id)!;
          g.setAttribute("class", `item ${it.kind} ${cls(it)}`);
          g.querySelector("text")!.textContent = it.label;
        }
        for (const a of Object.values(state.arrows)) {
          const { g, tag } = arrows.get(a.id)!;
          g.setAttribute("class", `arrow ${cls(a)}${a.label ? "" : " bare"}`);
          tag.querySelector("text")!.textContent = a.label;
          const w = a.label.length * 10 + 20;
          tag.querySelector("rect")!.setAttribute("width", String(w));
          tag.querySelector("rect")!.setAttribute("x", String(-w / 2));
        }
        if (step === last + 1) {
          for (const [verb, ...ids] of cfg.steps[step - 1] ?? []) {
            if (verb !== "pulse") continue;
            for (const id of ids) {
              const g = items.get(id);
              if (!g) continue;
              g.classList.remove("pulse");
              void g.getBoundingClientRect();
              g.classList.add("pulse");
            }
          }
        }
        last = step;
        animate();
      },
      destroy: () => cancelAnimationFrame(frame),
    };
  },
};
