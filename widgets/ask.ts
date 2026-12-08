import { fields, h, type Widget } from "./types";

type Cfg = { q: string };
type Cloud = [word: string, count: number][];

// Open question: everyone types a short answer, everyone sees a live word cloud.
export const ask: Widget<Cfg> = {
  snippet: "```ask\nq: One word for how git feels right now?\n```\n",

  parse(body) {
    const q = fields(body).field("q");
    if (!q) throw new Error(`ask needs q:, got:\n${body}`);
    return { q };
  },

  steps: () => 0,
  accept: (_, v) => typeof v === "string" && v.trim().length > 0 && v.length <= 40,
  tally(_, answers) {
    const counts = new Map<string, number>();
    for (const a of answers) {
      const word = (a as string).trim().toLowerCase();
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 40);
  },

  mount(host, cfg, ctx) {
    const input = h("input", { placeholder: "Type your answer", maxLength: 40, ariaLabel: cfg.q });
    const form = h("form", { className: "ask" }, input, h("button", { className: "primary" }, "Send"));
    const cloud = h("div", { className: "cloud", ariaLive: "polite" });
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      ctx.answer(input.value.trim());
      input.value = "";
    };
    host.replaceChildren(h("h2", {}, cfg.q), ...(ctx.presenter ? [] : [form]), cloud);

    return {
      update() {
        const words = (ctx.result() as Cloud | undefined) ?? [];
        const max = words[0]?.[1] ?? 1;
        if (!words.length) return cloud.replaceChildren(h("p", { className: "muted" }, "Answers appear here as people send them."));
        cloud.replaceChildren(
          ...words.map(([word, n], i) => {
            const span = h("span", { className: `word l${i % 6}`, title: `${n}` }, word);
            span.style.fontSize = `${0.9 + (n / max) * 1.8}rem`;
            return span;
          }),
        );
      },
    };
  },
};
