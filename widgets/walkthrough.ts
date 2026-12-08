import { h, type Widget } from "./types";

/*
```walkthrough
focus: 1-2 | 4 | 6-8
const a = 1
...
```
Each focus group is one step; other lines dim.
*/
type Cfg = { lines: string[]; focus: [number, number][][] };

const TOKEN = /(\/\/.*$|#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|\b(const|let|var|function|return|if|else|for|while|import|from|export|class|new|await|async|def|in|of|true|false|null|undefined|None|True|False)\b|\b(\d+(?:\.\d+)?)\b/g;

/** Light tinting: comments, strings, keywords, numbers. Builds text nodes, never HTML. */
function tint(line: string) {
  const out = h("span", { className: "ln" });
  let at = 0;
  for (const m of line.matchAll(TOKEN)) {
    out.append(line.slice(at, m.index));
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : "n";
    out.append(h("span", { className: `t${cls}` }, m[0]));
    at = m.index + m[0].length;
  }
  out.append(line.slice(at) || " ");
  return out;
}

export const walkthrough: Widget<Cfg> = {
  snippet: "```walkthrough\nfocus: 1 | 2-3 | 5\nconst user = await getUser()\nif (!user) {\n  return null\n}\nreturn user.name\n```\n",

  parse(body) {
    const all = body.replace(/\n$/, "").split("\n");
    const head = all[0]?.match(/^\s*focus:\s*(.*)$/);
    const lines = head ? all.slice(1) : all;
    const focus = (head?.[1] ?? "").split("|").map((g) => g.trim()).filter(Boolean).map((g) =>
      g.split(",").map((r) => {
        const [a, b = a] = r.trim().split("-").map(Number);
        if (!Number.isInteger(a) || !Number.isInteger(b) || a! < 1 || b! > lines.length || a! > b!) {
          throw new Error(`walkthrough: bad line range "${r.trim()}" (code has ${lines.length} lines)`);
        }
        return [a!, b!] as [number, number];
      }));
    return { lines, focus };
  },

  steps: (cfg) => cfg.focus.length,

  mount(host, cfg) {
    const rows = cfg.lines.map((l, i) => h("div", { className: "row" }, h("span", { className: "num" }, String(i + 1)), tint(l)));
    const pre = h("pre", { className: "walk" }, ...rows);
    host.replaceChildren(pre);
    return {
      update(step) {
        const ranges = cfg.focus[step - 1];
        pre.classList.toggle("focusing", !!ranges);
        let first: HTMLElement | undefined;
        rows.forEach((row, i) => {
          const on = !!ranges?.some(([a, b]) => i + 1 >= a && i + 1 <= b);
          row.classList.toggle("on", on);
          if (on) first ??= row;
        });
        first?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      },
    };
  },
};
