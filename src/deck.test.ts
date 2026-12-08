import { expect, test } from "bun:test";
import { parseDeck } from "./deck";
import { validAsset, validSlug } from "./shared";

test("steps, media and widgets", () => {
  const slides = parseDeck(
    "# A\n\n- one {step}\n- two {step}\n\n![](meme.gif)\n\n![](clip.mp4)\n---\n```poll\nq: Q?\noptions: a | b\nanswer: 0\n```",
    "demo",
  );
  expect(slides[0]!.frags).toBe(2);
  expect(slides[0]!.html).toContain('src="/d/demo/assets/meme.gif"');
  expect(slides[0]!.html).toContain("<video");
  expect(slides[0]!.html.match(/data-step/g)?.length).toBe(2);
  expect(slides[1]!.widget?.type).toBe("poll");
});

test("a bad widget block rejects the whole deck", () => {
  expect(() => parseDeck("```poll\nq: no options\n```", "x")).toThrow("poll needs");
});

test("slugs and asset names cannot escape their folder", () => {
  expect(validSlug("git-workshop")).toBe(true);
  for (const bad of ["../x", "a/b", ".", "", "A"]) expect(validSlug(bad)).toBe(false);
  for (const bad of ["../x", "a/b", "..", ".env"]) expect(validAsset(bad)).toBe(false);
});

test("speaker notes are split off the slide", () => {
  const [slide] = parseDeck("# Title\n\nShown\n\n???\nSay hello first", "x");
  expect(slide!.html).not.toContain("hello");
  expect(slide!.notes).toContain("Say hello first");
});

test("columns keep the heading on top and step kinds are kept", () => {
  const [slide] = parseDeck("## Compare\n\nleft {step:left}\n|||\nright {step:zoom}", "x");
  expect(slide!.html.indexOf("<h2>")).toBeLessThan(slide!.html.indexOf('class="cols"'));
  expect(slide!.html).toContain('data-step="left"');
  expect(slide!.html).toContain('data-step="zoom"');
  expect(slide!.frags).toBe(2);
});

test("--- starts a column and -- stacks slides below, listed column by column", () => {
  const slides = parseDeck("# A\n---\n## B\n--\n## B2\n--\n## B3\n---\n## C", "x");
  expect(slides.map((s) => [s.col, s.row])).toEqual([
    [0, 0],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 0],
  ]);
});
