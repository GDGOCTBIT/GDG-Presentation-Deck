import { widgets } from "../widgets";

export type Slide = {
  html: string;
  widget?: { type: string; cfg: unknown };
  /** Reveal-on-next-press elements marked with {step} or {step:kind}; they come before the widget's own steps. */
  frags: number;
  steps: number;
  /** Speaker notes: everything after a `???` line. Only sent to the presenter. */
  notes?: string;
};

const FENCE = new RegExp("```(" + Object.keys(widgets).join("|") + ")\\n([\\s\\S]*?)```");
const STEP = /[ \t]*\{step(?::(up|left|zoom|mark|strike))?\}/g;

const md = (text: string) => Bun.markdown.html(text.replace(STEP, (_, kind = "up") => `<i data-step="${kind}"></i>`));

/** `|||` lines split a slide into columns; a leading heading stays above them. */
function body(text: string) {
  const parts = text.split(/^\|\|\|$/m);
  if (parts.length === 1) return md(text);
  const heading = /^\s*(#{1,3} .*)\n/.exec(parts[0]!);
  if (heading) parts[0] = parts[0]!.slice(heading[0].length);
  return `${heading ? md(heading[1]!) : ""}<div class="cols">${parts.map((p) => `<div>${md(p)}</div>`).join("")}</div>`;
}

function media(html: string, slug: string) {
  return html
    // bare filenames resolve to this deck's assets folder
    .replace(/(<(?:img|video)\b[^>]*?\bsrc=")([^"]+)"/g, (m, pre: string, src: string) =>
      /^(\/|[a-z][a-z0-9+.-]*:)/i.test(src) ? m : `${pre}/d/${slug}/assets/${src.replace(/^assets\//, "")}"`)
    .replace(/<img\b[^>]*?\bsrc="([^"]+\.(?:mp4|webm))"[^>]*>/gi,
      '<video src="$1" autoplay loop muted playsinline controls></video>');
}

export function parseDeck(md: string, slug: string): Slide[] {
  const slides = md
    .split(/^---$/m)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((slide) => {
      const [src = "", notes] = slide.split(/^\?\?\?$/m);
      const m = FENCE.exec(src);
      const widget = m ? { type: m[1]!, cfg: widgets[m[1]!]!.parse(m[2]!) } : undefined;
      const text = m ? src.replace(FENCE, "") : src;
      const frags = text.match(STEP)?.length ?? 0;
      const html = media(body(text), slug);
      return {
        html,
        widget,
        frags,
        steps: frags + (widget ? widgets[widget.type]!.steps(widget.cfg) : 0),
        notes: notes?.trim() ? Bun.markdown.html(notes) : undefined,
      };
    });
  if (!slides.length) throw new Error("deck has no slides");
  return slides;
}
