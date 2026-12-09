import { fields, h, type Widget } from "./types";

type Cfg = { q: string; options: string[]; answer: number };

export const poll: Widget<Cfg> = {
  snippet: "```poll\nq: Your question?\noptions: First | Second | Third\nanswer: 1\n```\n",

  parse(body) {
    const { field } = fields(body);
    const q = field("q");
    const options = field("options")
      ?.split("|")
      .map((o) => o.trim());
    const answer = Number(field("answer"));
    if (!q || !options?.length || !Number.isInteger(answer) || !options[answer]) {
      throw new Error(`poll needs q:, options: a | b and answer: <index>, got:\n${body}`);
    }
    return { q, options, answer };
  },

  // One step: the presenter's next press reveals the right answer and closes voting.
  steps: () => 1,
  accept: (cfg, v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < cfg.options.length,
  tally(cfg, answers) {
    const c = cfg.options.map(() => 0);
    for (const a of answers) c[a as number]!++;
    return c;
  },

  mount(host, cfg, ctx) {
    const opts = h("div", { className: "opts" });
    host.replaceChildren(h("h2", {}, cfg.q), opts);
    let answered = false;
    opts.addEventListener("click", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i !== undefined && !answered) ctx.answer(Number(i));
    });

    return {
      update(step) {
        answered = step >= 1;
        const c = (ctx.result() as number[] | undefined) ?? cfg.options.map(() => 0);
        const total = c.reduce((a, b) => a + b, 0);
        const mine = ctx.mine();
        const reveal = mine !== undefined || ctx.presenter;
        opts.replaceChildren(
          ...cfg.options.map((label, i) => {
            const bar = h("span", { className: "bar" });
            bar.style.width = `${reveal && total ? (c[i]! / total) * 100 : 0}%`;
            const b = h(
              "button",
              {
                type: "button",
                disabled: answered,
                className: `opt${mine === i ? " mine" : ""}${answered && i === cfg.answer ? " right" : ""}${answered && mine === i && i !== cfg.answer ? " wrong" : ""}`,
              },
              bar,
              h("span", {}, label),
            );
            b.dataset.i = String(i);
            if (reveal) b.append(h("b", {}, String(c[i])));
            return b;
          }),
        );
      },
    };
  },
};
