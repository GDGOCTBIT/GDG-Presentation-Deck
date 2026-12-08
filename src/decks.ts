import { mkdir, readdir } from "node:fs/promises";

const ROOT = "decks";

// Slugs and asset names become file paths, so they must never contain "/" or "..".
export const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(s);
export const validAsset = (s: string) => /^\w[\w.-]*$/.test(s);
export const ASSET_EXT = /\.(png|jpe?g|gif|webp|mp4|webm)$/i;

export const deckFile = (slug: string) => `${ROOT}/${slug}/deck.md`;
export const assetFile = (slug: string, name: string) => `${ROOT}/${slug}/assets/${name}`;

const titleOf = (md: string, fallback: string) => /^#\s+(.+)$/m.exec(md)?.[1]?.trim() ?? fallback;

export async function listDecks() {
  const dirs = (await readdir(ROOT, { withFileTypes: true })).filter((d) => d.isDirectory());
  const decks = await Promise.all(
    dirs.map(async ({ name }) => {
      const file = Bun.file(deckFile(name));
      return (await file.exists()) ? { slug: name, title: titleOf(await file.text(), name) } : null;
    }),
  );
  return decks.filter((d) => d !== null).sort((a, b) => a.title.localeCompare(b.title));
}

export async function createDeck(title: string) {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "deck";
  let slug = base;
  for (let n = 2; await Bun.file(deckFile(slug)).exists(); n++) slug = `${base}-${n}`;
  await mkdir(`${ROOT}/${slug}/assets`, { recursive: true });
  await Bun.write(deckFile(slug), `# ${title}\n\nA first slide.\n\n---\n\n## Second slide\n\n- Point one {step}\n- Point two {step}\n`);
  return slug;
}
