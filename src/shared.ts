// Shared by the Worker, the browser and the check script.
export const REACTIONS = ["👏", "😂", "🤯", "❤️", "🔥", "🤔"];

// Slugs and asset names become repository paths, so they must never contain "/" or "..".
export const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(s);
export const validAsset = (s: string) => /^\w[\w.-]*$/.test(s);
export const ASSET_EXT = /\.(png|jpe?g|gif|webp|mp4|webm)$/i;
export const MAX_UPLOAD = 25 * 1024 * 1024;

export const deckPath = (slug: string) => `decks/${slug}/deck.md`;
export const assetPath = (slug: string, name: string) => `decks/${slug}/assets/${name}`;
export const titleOf = (md: string, fallback: string) => /^#\s+(.+)$/m.exec(md)?.[1]?.trim() ?? fallback;

export function slugify(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "deck";
}

export const starterDeck = (title: string) =>
  `# ${title}\n\nA first slide.\n\n---\n\n## Second slide\n\n- Point one {step}\n- Point two {step}\n`;
