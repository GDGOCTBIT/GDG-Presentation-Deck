import { fields, type Widget } from "./types";

type Cfg = { q: string; options: string[]; answer: number };

// Votes live on the server (the engine counts any slide whose widget type is "poll").
export const poll: Widget<Cfg> = {
  snippet: "```poll\nq: Your question?\noptions: First | Second | Third\nanswer: 1\n```\n",

  parse(body) {
    const { field } = fields(body);
    const q = field("q");
    const options = field("options")?.split("|").map((o) => o.trim());
    const answer = Number(field("answer"));
    if (!q || !options?.length || !Number.isInteger(answer) || !options[answer]) {
      throw new Error(`bad poll block:\n${body}`);
    }
    return { q, options, answer };
  },

  steps: () => 0,

  mount(host, cfg, ctx) {
    host.innerHTML = `<h2></h2><div class="opts"></div>`;
    host.querySelector("h2")!.textContent = cfg.q;
    const opts = host.querySelector<HTMLElement>(".opts")!;
    opts.addEventListener("click", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i !== undefined) ctx.vote(Number(i));
    });

    return {
      update() {
        const c = ctx.counts() ?? cfg.options.map(() => 0);
        const total = c.reduce((a, b) => a + b, 0);
        const mine = ctx.myVote();
        const reveal = mine !== undefined || ctx.presenter;
        opts.replaceChildren(
          ...cfg.options.map((label, i) => {
            const b = document.createElement("button");
            b.dataset.i = String(i);
            b.className = `opt${mine === i ? " mine" : ""}${reveal && i === cfg.answer ? " right" : ""}`;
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
      },
    };
  },
};
