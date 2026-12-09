import { expect, test } from "bun:test";
import { layout, stateAt } from "./model";

test("merge makes a two-parent commit; fast-forward does not", () => {
  const diverged = stateAt(["commit", "checkout -b f", "commit", "checkout main", "commit", "merge f"], 6);
  expect(diverged.commits.at(-1)!.parents.length).toBe(2);

  const ff = stateAt(["commit", "checkout -b f", "commit", "checkout main", "merge f"], 5);
  expect(ff.commits.length).toBe(2);
  expect(ff.branches.main).toBe(ff.branches.f);

  const noFf = stateAt(["commit", "checkout -b f", "commit", "checkout main", "merge --no-ff f"], 5);
  expect(noFf.commits.at(-1)!.parents).toEqual([1, 2]);
  expect(noFf.commits.at(-1)!.lane).toBe("main");
});

test("branch -d removes the label but keeps its commits", () => {
  const s = stateAt(["commit", "checkout -b f", "commit", "checkout main", "merge --no-ff f", "branch -d f"], 6);
  expect("f" in s.branches).toBe(false);
  expect(layout(s).ghosts.size).toBe(0);
  expect(() => stateAt(["commit", "branch -d main"], 2)).toThrow("you're on it");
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
