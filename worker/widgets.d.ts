// What the Worker uses of each widget. Type-checking the real module here would pull in its
// browser drawing code, whose DOM types clash with Cloudflare's; the bundle still uses the real one.
type ServerWidget = {
  parse(body: string): unknown;
  steps(cfg: unknown): number;
  accept?(cfg: unknown, value: unknown): boolean;
  tally?(cfg: unknown, answers: unknown[]): unknown;
};
export declare const widgets: Record<string, ServerWidget>;
