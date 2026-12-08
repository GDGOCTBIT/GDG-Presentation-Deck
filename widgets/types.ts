// A widget is a fenced block in deck.md (```name ... ```). Add one by writing a file
// that implements this and registering it in widgets/index.ts.
export type Ctx = {
  slide: number;
  presenter: boolean;
  /** The server's tally of everyone's answers for this slide (see `tally`). */
  result: () => unknown;
  /** This viewer's last answer, if any. */
  mine: () => unknown;
  answer: (value: unknown) => void;
  /** Milliseconds since the room arrived on this slide (or since this viewer opened it). */
  since: () => number;
};

export type Mounted = { update(step: number): void; destroy?(): void };

export type Widget<C = unknown> = {
  /** Text the editor inserts for this widget. */
  snippet: string;
  /** Runs on the server when a deck is loaded or saved; throw to reject a bad block. */
  parse(body: string): C;
  /** Extra "next" presses this widget needs. */
  steps(cfg: C): number;
  /** `update` is called on every render with the widget's own step (0-based). */
  mount(host: HTMLElement, cfg: C, ctx: Ctx): Mounted;
  /** Server: is this an acceptable answer from a viewer? Widgets without it take no input. */
  accept?(cfg: C, value: unknown): boolean;
  /** Server: summarise all answers (one per viewer); the result is sent to everyone. */
  tally?(cfg: C, answers: unknown[]): unknown;
};

export function fields(body: string) {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  return { lines, field: (key: string) => lines.find((l) => l.startsWith(`${key}:`))?.slice(key.length + 1).trim() };
}

/** Splits `a "two words" b` into ["a", "two words", "b"]. */
export const tokens = (line: string) => [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]!);

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
}
