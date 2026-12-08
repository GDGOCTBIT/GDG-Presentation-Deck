export type Ctx = {
  slide: number;
  presenter: boolean;
  result: () => unknown;
  mine: () => unknown;
  answer: (value: unknown) => void;
  since: () => number;
};

export type Mounted = { update(step: number): void; destroy?(): void };

export type Widget<C = unknown> = {
  snippet: string;
  parse(body: string): C;
  steps(cfg: C): number;
  mount(host: HTMLElement, cfg: C, ctx: Ctx): Mounted;
  accept?(cfg: C, value: unknown): boolean;
  tally?(cfg: C, answers: unknown[]): unknown;
};

export function fields(body: string) {
  const lines = body
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return {
    lines,
    field: (key: string) =>
      lines
        .find((l) => l.startsWith(`${key}:`))
        ?.slice(key.length + 1)
        .trim(),
  };
}

export const tokens = (line: string) => [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]!);

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...kids: (Node | string)[]
) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
}
