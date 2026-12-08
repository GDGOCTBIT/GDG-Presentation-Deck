import { stateAt } from "./gitmodel";

export type Widget =
  | { type: "git-graph"; commands: string[]; sandbox: boolean }
  | { type: "poll"; q: string; options: string[]; answer: number };
export type Slide = { html: string; widget?: Widget; steps: number };

const FENCE = /```(git-graph|poll)\n([\s\S]*?)```/;

function parseWidget(type: string, body: string): Widget {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  const field = (key: string) => lines.find((l) => l.startsWith(`${key}:`))?.slice(key.length + 1).trim();

  if (type === "git-graph") {
    const commands = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
    stateAt(commands, commands.length); // fail at boot, not mid-workshop, on a bad script
    return { type, commands, sandbox: field("sandbox") === "true" };
  }
  const q = field("q");
  const options = field("options")?.split("|").map((o) => o.trim());
  const answer = Number(field("answer"));
  if (!q || !options?.length || !Number.isInteger(answer) || !options[answer]) {
    throw new Error(`bad poll block:\n${body}`);
  }
  return { type: "poll", q, options, answer };
}

export function parseDeck(md: string): Slide[] {
  return md
    .split(/^---$/m)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((src) => {
      const m = FENCE.exec(src);
      const widget = m ? parseWidget(m[1]!, m[2]!) : undefined;
      const text = m ? src.replace(FENCE, "") : src;
      return {
        html: Bun.markdown.html(text),
        widget,
        steps: widget?.type === "git-graph" ? widget.commands.length : 0,
      };
    });
}
