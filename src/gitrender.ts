import { layout, type State } from "./gitmodel";

const NS = "http://www.w3.org/2000/svg";
const PAD = 40;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

function layer(svg: SVGSVGElement, name: string) {
  return (svg.querySelector(`.${name}`) ?? svg.appendChild(svgEl("g", { class: name }))) as SVGGElement;
}

// Keyed update: existing nodes keep their element so CSS transitions animate the move.
function upsert(parent: Element, key: string, make: () => SVGGElement): { g: SVGGElement; fresh: boolean } {
  const found = parent.querySelector<SVGGElement>(`[data-k="${CSS.escape(key)}"]`);
  if (found) return { g: found, fresh: false };
  const g = make();
  g.dataset.k = key;
  parent.appendChild(g);
  return { g, fresh: true };
}

export function renderGraph(host: HTMLElement, state: State) {
  const svg = (host.querySelector("svg") ??
    host.appendChild(svgEl("svg", { class: "gitgraph" }))) as SVGSVGElement;
  const edges = layer(svg, "edges");
  const nodes = layer(svg, "nodes");
  const tags = layer(svg, "tags");
  const { pos, ghosts, lanes, columns } = layout(state);

  // Minimum size keeps small graphs from being scaled up to fill the slide.
  const w = Math.max(columns * 70 + PAD, 720);
  const h = Math.max(lanes * 70 + PAD + 30, 300);
  svg.setAttribute("viewBox", `${-PAD} ${-PAD - 30} ${w} ${h}`);
  svg.setAttribute("preserveAspectRatio", "xMinYMin meet");

  edges.replaceChildren();
  for (const c of state.commits) {
    const to = pos.get(c.id)!;
    for (const p of c.parents) {
      const from = pos.get(p)!;
      const path = svgEl("path", {
        d: `M${from.x} ${from.y} C${from.x + 30} ${from.y} ${to.x - 30} ${to.y} ${to.x} ${to.y}`,
        class: ghosts.has(c.id) ? "edge ghost" : "edge",
      });
      edges.appendChild(path);
    }
  }

  const ids = new Set(state.commits.map((c) => String(c.id)));
  nodes.querySelectorAll<SVGGElement>("[data-k]").forEach((g) => ids.has(g.dataset.k!) || g.remove());
  for (const c of state.commits) {
    const { x, y, lane } = pos.get(c.id)!;
    const { g, fresh } = upsert(nodes, String(c.id), () => {
      const g = svgEl("g", { class: "node enter" });
      g.append(svgEl("circle", { r: 18 }), svgEl("text", { "text-anchor": "middle", dy: 4 }));
      g.querySelector("text")!.textContent = c.label;
      return g;
    });
    g.style.transform = `translate(${x}px, ${y}px)`;
    g.setAttribute("class", `node lane${lane % 6}${ghosts.has(c.id) ? " ghost" : ""}${fresh ? " enter" : ""}`);
    if (fresh) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove("enter")));
  }

  const names = Object.keys(state.branches);
  tags.querySelectorAll<SVGGElement>("[data-k]").forEach((g) => names.includes(g.dataset.k!) || g.remove());
  const stacked = new Map<number, number>();
  for (const name of names) {
    const tipId = state.branches[name]!;
    const { x, y } = pos.get(tipId)!;
    const n = stacked.get(tipId) ?? 0;
    stacked.set(tipId, n + 1);
    const label = name === state.head ? `${name} ← HEAD` : name;
    const { g } = upsert(tags, name, () => {
      const g = svgEl("g", { class: "tag" });
      g.append(svgEl("rect", { rx: 4, height: 20, y: -14 }), svgEl("text", { x: 8 }));
      return g;
    });
    g.querySelector("text")!.textContent = label;
    g.querySelector("rect")!.setAttribute("width", String(label.length * 7.5 + 16));
    g.style.transform = `translate(${x - 18}px, ${y - 38 - n * 24}px)`;
    g.classList.toggle("head", name === state.head);
  }
}
