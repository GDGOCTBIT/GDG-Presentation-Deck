import { fields, h, type Widget } from "./types";

type Cfg = { seconds: number; label: string };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Counts down from when the room reached this slide, so late joiners see the same clock.
export const timer: Widget<Cfg> = {
  snippet: "```timer\nminutes: 3\nlabel: Try it on your machine\n```\n",

  parse(body) {
    const { field } = fields(body);
    const minutes = Number(field("minutes") ?? 0);
    const seconds = Math.round(minutes * 60 + Number(field("seconds") ?? 0));
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 3 * 3600) throw new Error(`timer needs minutes: or seconds:, got:\n${body}`);
    return { seconds, label: field("label") ?? "" };
  },

  steps: () => 0,

  mount(host, cfg, ctx) {
    const R = 90;
    const C = 2 * Math.PI * R;
    host.innerHTML = `<div class="timer"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="${R}"/><circle class="fill" cx="100" cy="100" r="${R}" stroke-dasharray="${C}"/></svg><div class="clock" role="timer"></div></div>`;
    const wrap = host.querySelector<HTMLElement>(".timer")!;
    const fill = host.querySelector<SVGCircleElement>(".fill")!;
    const clock = host.querySelector<HTMLElement>(".clock")!;
    if (cfg.label) wrap.append(h("p", { className: "timer-label" }, cfg.label));

    const tick = () => {
      const left = Math.max(0, Math.ceil(cfg.seconds - ctx.since() / 1000));
      clock.textContent = left ? fmt(left) : "Time’s up";
      fill.style.strokeDashoffset = String(C * (1 - left / cfg.seconds));
      wrap.classList.toggle("low", left > 0 && left <= Math.max(10, cfg.seconds * 0.1));
      wrap.classList.toggle("done", left === 0);
    };
    const id = setInterval(tick, 250);
    return { update: tick, destroy: () => clearInterval(id) };
  },
};
