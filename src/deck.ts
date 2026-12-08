import { marked } from "marked";
import { widgets } from "#widgets";

const html = (text: string) => marked.parse(text, { async: false, gfm: true });

export type Slide = {
  html: string;
  widget?: { type: string; cfg: unknown };
  /** Reveal-on-next-press elements marked with {step} or {step:kind}; they come before the widget's own steps. */
  frags: number;
  steps: number;
  /** Speaker notes: everything after a `???` line. Only sent to the presenter. */
  notes?: string;
  /** Grid position: `---` starts a new column, `--` stacks a slide below. Slides are listed column by column. */
  col: number;
  row: number;
};

const FENCE = new RegExp("```(" + Object.keys(widgets).join("|") + ")\\n([\\s\\S]*?)```");
const STEP = /[ \t]*\{step(?::(up|left|zoom|mark|strike))?\}/g;

const md = (text: string) => html(text.replace(STEP, (_, kind = "up") => `<i data-step="${kind}"></i>`));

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

function parseSlide(slide: string, slug: string, col: number, row: number): Slide {
  const [src = "", notes] = slide.split(/^\?\?\?$/m);
  const m = FENCE.exec(src);
  const widget = m ? { type: m[1]!, cfg: widgets[m[1]!]!.parse(m[2]!) } : undefined;
  const text = m ? src.replace(FENCE, "") : src;
  const frags = text.match(STEP)?.length ?? 0;
  return {
    html: media(body(text), slug),
    widget,
    frags,
    steps: frags + (widget ? widgets[widget.type]!.steps(widget.cfg) : 0),
    notes: notes?.trim() ? html(notes) : undefined,
    col,
    row,
  };
}

export function parseDeck(md: string, slug: string): Slide[] {
  const slides: Slide[] = [];
  let col = 0;
  for (const column of md.split(/^---$/m)) {
    const rows = column.split(/^--$/m).map((s) => s.trim()).filter(Boolean);
    if (!rows.length) continue;
    rows.forEach((src, row) => slides.push(parseSlide(src, slug, col, row)));
    col++;
  }
  if (!slides.length) throw new Error("deck has no slides");
  return slides;
}
