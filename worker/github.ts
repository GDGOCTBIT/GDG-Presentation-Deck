// Minimal GitHub Contents API client. Every write is a commit on GITHUB_BRANCH.
export type GitHubEnv = { GITHUB_TOKEN: string; GITHUB_REPO: string; GITHUB_BRANCH: string; GITHUB_API?: string };

export class Conflict extends Error {}

function toBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const fromBase64Utf8 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

export class GitHub {
  constructor(private env: GitHubEnv) {}

  private async call(path: string, init: RequestInit = {}, accept = "application/vnd.github+json") {
    const res = await fetch(`${this.env.GITHUB_API ?? "https://api.github.com"}/repos/${this.env.GITHUB_REPO}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${this.env.GITHUB_TOKEN}`,
        accept,
        "user-agent": "gdg-presentation-deck",
        "x-github-api-version": "2022-11-28",
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
    });
    if (res.status === 409 || (res.status === 422 && init.method === "PUT")) throw new Conflict(await res.text());
    return res;
  }

  private static async ok(res: Response) {
    if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res;
  }

  private contents(path: string) {
    return `/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  }

  /** A text file and its blob sha, or null if it does not exist. */
  async readText(path: string): Promise<{ text: string; sha: string } | null> {
    const res = await this.call(`${this.contents(path)}?ref=${encodeURIComponent(this.env.GITHUB_BRANCH)}`);
    if (res.status === 404) return null;
    const j = (await (await GitHub.ok(res)).json()) as { content: string; encoding: string; sha: string };
    if (j.encoding !== "base64") throw new Error(`${path} is over 1 MB, too large to edit`);
    return { text: fromBase64Utf8(j.content), sha: j.sha };
  }

  /** Raw file bytes as a streaming response, or null if missing. */
  async readRaw(path: string): Promise<Response | null> {
    const res = await this.call(`${this.contents(path)}?ref=${encodeURIComponent(this.env.GITHUB_BRANCH)}`, {}, "application/vnd.github.raw+json");
    if (res.status === 404) return null;
    return GitHub.ok(res);
  }

  /** Create or update a file. Pass the sha you read to update; a stale sha throws Conflict. Returns the new sha. */
  async write(path: string, content: string | Uint8Array, message: string, sha?: string): Promise<string> {
    const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
    const res = await this.call(this.contents(path), {
      method: "PUT",
      body: JSON.stringify({ message, content: toBase64(bytes), branch: this.env.GITHUB_BRANCH, ...(sha ? { sha } : {}) }),
    });
    return ((await (await GitHub.ok(res)).json()) as { content: { sha: string } }).content.sha;
  }

  /** Sha of a file, or null if it does not exist (works for files of any size). */
  async sha(path: string): Promise<string | null> {
    const res = await this.call(`${this.contents(path)}?ref=${encodeURIComponent(this.env.GITHUB_BRANCH)}`, {}, "application/vnd.github.object+json");
    if (res.status === 404) return null;
    return ((await (await GitHub.ok(res)).json()) as { sha: string }).sha;
  }

  async remove(path: string, message: string) {
    const sha = await this.sha(path);
    if (!sha) return;
    await GitHub.ok(await this.call(this.contents(path), { method: "DELETE", body: JSON.stringify({ message, sha, branch: this.env.GITHUB_BRANCH }) }));
  }

  /** Every file path in the branch, with sizes. */
  async tree(): Promise<{ path: string; size: number }[]> {
    const res = await GitHub.ok(await this.call(`/git/trees/${encodeURIComponent(this.env.GITHUB_BRANCH)}?recursive=1`));
    const j = (await res.json()) as { tree: { path: string; type: string; size?: number }[] };
    return j.tree.filter((t) => t.type === "blob").map((t) => ({ path: t.path, size: t.size ?? 0 }));
  }
}
