import { fields, type Widget } from "../types";
import { apply, stateAt, type State } from "./model";
import { renderGraph } from "./render";

type Cfg = { commands: string[]; sandbox: boolean };

export const gitGraph: Widget<Cfg> = {
  snippet: "```git-graph\n- commit\n- checkout -b feature\n- commit\n- checkout main\n- merge feature\n```\n",

  parse(body) {
    const { lines, field } = fields(body);
    const commands = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
    stateAt(commands, commands.length); // reject a bad script on save, not mid-workshop
    return { commands, sandbox: field("sandbox") === "true" };
  },

  steps: (cfg) => cfg.commands.length,

  mount(host, cfg) {
    host.innerHTML = `<div class="graph"></div><code class="caption"></code>`;
    const graph = host.querySelector<HTMLElement>(".graph")!;
    const caption = host.querySelector<HTMLElement>(".caption")!;
    let step = -1;
    let sandbox: State | null = null;

    const show = (text: string, error = false) => {
      caption.textContent = text;
      caption.classList.toggle("err", error);
    };

    if (cfg.sandbox) {
      const form = document.createElement("form");
      form.className = "sandbox";
      form.innerHTML = `<input placeholder="try: commit · checkout -b x · merge x · rebase main" autocomplete="off">`;
      const input = form.querySelector("input")!;
      form.onsubmit = (e) => {
        e.preventDefault();
        try {
          sandbox = apply(sandbox ?? stateAt(cfg.commands, step), input.value);
          renderGraph(graph, sandbox);
          show(`$ git ${input.value.replace(/^git\s+/, "")}`);
          input.value = "";
        } catch (err) {
          show((err as Error).message, true); // the user typed it, so tell them why it failed
        }
      };
      host.append(form);
    }

    return {
      update(s) {
        if (s !== step) sandbox = null;
        step = s;
        if (sandbox) return;
        renderGraph(graph, stateAt(cfg.commands, s));
        show(s ? `$ git ${cfg.commands[s - 1]}` : "");
      },
    };
  },
};
