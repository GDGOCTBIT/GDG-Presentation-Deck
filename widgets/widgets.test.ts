import { expect, test } from "bun:test";
import { ask } from "./ask";
import { parseScene, stateAt } from "./scene";
import { terminal } from "./terminal";
import { walkthrough } from "./walkthrough";

const SCENE = `box a "A" 10 50
box b "B, with comma" 90 50
arrow ab a b "go" hidden
step: show ab, move a 50 20, glow b
step: label b "done, really", color a l3`;

test("scene steps fold in order", () => {
  const cfg = parseScene(SCENE);
  expect(cfg.steps.length).toBe(2);
  const s1 = stateAt(cfg, 1);
  expect(s1.arrows.ab!.shown).toBe(true);
  expect(s1.items.a!.x).toBe(500);
  expect(s1.items.b!.glow).toBe(true);
  const s2 = stateAt(cfg, 2);
  expect(s2.items.b!.label).toBe("done, really");
  expect(s2.items.a!.color).toBe(3);
  expect(stateAt(cfg, 0).items.a!.x).toBe(100);
});

test("scene rejects typos at save time", () => {
  expect(() => parseScene(`box a "A" 1 1\nstep: show zz`)).toThrow('unknown id "zz"');
  expect(() => parseScene(`box a "A" 1 1\nstep: fly a`)).toThrow('unknown action "fly"');
  expect(() => parseScene(`blob a "A" 1 1`)).toThrow("unknown shape");
});

test("scene zones take a size and can be revealed", () => {
  const cfg = parseScene(`zone gh "GitHub" 50 25 90 40 l5 hidden\nstep: show gh`);
  expect(cfg.start.items.gh).toMatchObject({ kind: "zone", w: 900, h: 200, color: 5, shown: false });
  expect(stateAt(cfg, 1).items.gh!.shown).toBe(true);
});

test("walkthrough ranges and terminal blocks", () => {
  expect(walkthrough.parse("focus: 1-2 | 3\na\nb\nc").focus).toEqual([[[1, 2]], [[3, 3]]]);
  expect(() => walkthrough.parse("focus: 4\na")).toThrow("bad line range");
  const t = terminal.parse("$ git status\nOn branch main\nclean\n$ ls");
  expect(t.blocks).toEqual([
    { cmd: "git status", out: "On branch main\nclean" },
    { cmd: "ls", out: "" },
  ]);
});

test("ask tallies words case-insensitively and rejects junk", () => {
  expect(ask.tally!({ q: "" }, ["Scary", "scary ", "fun"])).toEqual([
    ["scary", 2],
    ["fun", 1],
  ]);
  expect(ask.accept!({ q: "" }, "x".repeat(41))).toBe(false);
  expect(ask.accept!({ q: "" }, 5)).toBe(false);
});
