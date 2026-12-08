type ServerWidget = {
  parse(body: string): unknown;
  steps(cfg: unknown): number;
  accept?(cfg: unknown, value: unknown): boolean;
  tally?(cfg: unknown, answers: unknown[]): unknown;
};
export declare const widgets: Record<string, ServerWidget>;
