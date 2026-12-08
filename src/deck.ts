import { widgets } from "../widgets";

export type Slide = {
  html: string;
  widget?: { type: string; cfg: unknown };
  /** Reveal-on-next-press elements marked with {step}; they come before the widget's own steps. */
  frags: number;
  steps: number;
  /** Speaker notes: everything after a `???` line. Only sent to the presenter. */
  notes?: string;
};

const FENCE = new RegExp("```(" + Object.keys(widgets).join("|") + ")\\n([\\s\\S]*?)```");
const MARKER = "<i data-step></i>";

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
      const frags = text.match(/\{step\}/g)?.length ?? 0;
      const html = media(Bun.markdown.html(text.replace(/[ \t]*\{step\}/g, MARKER)), slug);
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
