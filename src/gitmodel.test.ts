import { expect, test } from "bun:test";
import { layout, stateAt } from "./gitmodel";

test("merge makes a two-parent commit; fast-forward does not", () => {
  const diverged = stateAt(["commit", "checkout -b f", "commit", "checkout main", "commit", "merge f"], 6);
  expect(diverged.commits.at(-1)!.parents.length).toBe(2);

  const ff = stateAt(["commit", "checkout -b f", "commit", "checkout main", "merge f"], 5);
  expect(ff.commits.length).toBe(2);
  expect(ff.branches.main).toBe(ff.branches.f);
});

test("rebase copies commits and ghosts the originals", () => {
  const s = stateAt(["commit", "checkout -b f", "commit", "checkout main", "commit", "checkout f", "rebase main"], 7);
  const copy = s.commits.at(-1)!;
  expect(copy.label).toBe("C2'");
  expect(copy.parents).toEqual([s.branches.main]);
  expect(layout(s).ghosts.has(2)).toBe(true);
});

test("bad input throws instead of corrupting state", () => {
  expect(() => stateAt(["checkout nope"], 1)).toThrow("unknown branch");
  expect(() => stateAt(["branch x"], 1)).toThrow("make a commit first");
});
