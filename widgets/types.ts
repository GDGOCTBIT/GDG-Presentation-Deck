// A widget is a fenced block in deck.md (```name ... ```). Add one by writing a file
// that implements this and registering it in widgets/index.ts.
export type Ctx = {
  slide: number;
  presenter: boolean;
  counts: () => number[] | undefined;
  myVote: () => number | undefined;
  vote: (option: number) => void;
};

export type Widget<C = unknown> = {
  /** Text the editor inserts for this widget. */
  snippet: string;
  /** Runs on the server when a deck is loaded or saved; throw to reject a bad block. */
  parse(body: string): C;
  /** Extra "next" presses this widget needs. */
  steps(cfg: C): number;
  /** `update` is called on every render with the widget's own step (0-based). */
  mount(host: HTMLElement, cfg: C, ctx: Ctx): { update(step: number): void };
};

export function fields(body: string) {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  return { lines, field: (key: string) => lines.find((l) => l.startsWith(`${key}:`))?.slice(key.length + 1).trim() };
}
