// Validate a deck the way the server will, and report what it contains.
// Usage: bun run check <slug>   (reads decks/<slug>/deck.md)
import { readdir } from "node:fs/promises";
import { parseDeck } from "../src/deck";
import { ASSET_EXT, deckPath, validAsset, validSlug } from "../src/shared";

const slug = process.argv[2] ?? "";
if (!validSlug(slug)) {
  console.error(`Usage: bun run check <slug>\nSlugs are lowercase letters, digits and dashes, e.g. "intro-to-git".`);
  process.exit(1);
}
const file = Bun.file(deckPath(slug));
if (!(await file.exists())) {
  console.error(`No deck at ${deckPath(slug)}`);
  process.exit(1);
}

let slides;
try {
  slides = parseDeck(await file.text(), slug);
} catch (err) {
  console.error(`✗ ${slug} would be rejected: ${(err as Error).message}`);
  process.exit(1);
}

const assets = new Set(await readdir(`decks/${slug}/assets`).catch(() => [] as string[]));
const problems: string[] = [];
for (const [i, s] of slides.entries()) {
  const title = /<h[1-3][^>]*>(.*?)<\/h[1-3]>/.exec(s.html)?.[1]?.replace(/<[^>]+>/g, "") ?? "(no heading)";
  const extra = [s.widget?.type, s.steps ? `${s.steps} steps` : "", s.notes ? "notes" : ""].filter(Boolean).join(", ");
  console.log(`${String(i + 1).padStart(3)}  col ${s.col} row ${s.row}  ${title}${extra ? `  [${extra}]` : ""}`);
  for (const [, src] of s.html.matchAll(/<(?:img|video)\b[^>]*?\bsrc="\/d\/[^/]+\/assets\/([^"]+)"/g)) {
    const name = decodeURIComponent(src!);
    if (!validAsset(name) || !ASSET_EXT.test(name)) problems.push(`slide ${i + 1}: "${name}" is not an allowed asset name (letters, digits, . _ -; png jpg gif webp mp4 webm)`);
    else if (!assets.has(name)) problems.push(`slide ${i + 1}: missing file decks/${slug}/assets/${name}`);
  }
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`\n✓ ${slug}: ${slides.length} slides, all media present`);
