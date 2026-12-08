import { h, type Widget } from "./types";

type Block = { cmd: string; out: string };
type Cfg = { title: string; blocks: Block[] };

export const terminal: Widget<Cfg> = {
  snippet:
    "```terminal\n$ git status\nOn branch main\nnothing to commit, working tree clean\n$ git switch -c feature\nSwitched to a new branch 'feature'\n```\n",

  parse(body) {
    const blocks: Block[] = [];
    let title = "terminal";
    for (const line of body.replace(/\n$/, "").split("\n")) {
      if (line.startsWith("title:") && !blocks.length) title = line.slice(6).trim();
      else if (line.startsWith("$ ")) blocks.push({ cmd: line.slice(2), out: "" });
      else if (blocks.length) blocks.at(-1)!.out += `${blocks.at(-1)!.out ? "\n" : ""}${line}`;
      else if (line.trim()) throw new Error(`terminal: output before the first "$ " command: ${line}`);
    }
    if (!blocks.length) throw new Error('terminal: add at least one line starting with "$ "');
    return { title, blocks };
  },

  steps: (cfg) => cfg.blocks.length,

  mount(host, cfg) {
    const screen = h("div", { className: "screen" });
    host.replaceChildren(h("div", { className: "term" }, h("div", { className: "term-bar" }, cfg.title), screen));
    let last = -1;
    let timer: ReturnType<typeof setInterval> | undefined;

    const block = (b: Block, typed = b.cmd.length, withOut = true) =>
      h(
        "div",
        { className: "blk" },
        h(
          "div",
          { className: "cmd" },
          h("span", { className: "prompt" }, "$ "),
          b.cmd.slice(0, typed),
          ...(withOut ? [] : [h("span", { className: "caret" })]),
        ),
        ...(withOut && b.out ? [h("div", { className: "out" }, b.out)] : []),
      );

    return {
      update(step) {
        clearInterval(timer);
        const done = cfg.blocks.slice(0, step).map((b) => block(b));
        screen.replaceChildren(
          ...done,
          ...(step === 0
            ? [
                h(
                  "div",
                  { className: "cmd" },
                  h("span", { className: "prompt" }, "$ "),
                  h("span", { className: "caret" }),
                ),
              ]
            : []),
        );
        if (step === last + 1 && step > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const b = cfg.blocks[step - 1]!;
          let typed = 0;
          let node = block(b, 0, false);
          screen.lastElementChild!.replaceWith(node);
          timer = setInterval(() => {
            typed++;
            const next = block(b, typed, typed >= b.cmd.length);
            node.replaceWith(next);
            node = next;
            screen.scrollTop = screen.scrollHeight;
            if (typed >= b.cmd.length) clearInterval(timer);
          }, 38);
        }
        last = step;
        screen.scrollTop = screen.scrollHeight;
      },
      destroy: () => clearInterval(timer),
    };
  },
};
