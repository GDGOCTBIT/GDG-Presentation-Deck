import type { Room } from "./room";

export type Env = {
  ROOMS: DurableObjectNamespace<Room>;
  ASSETS: Fetcher;
  GITHUB_REPO: string;
  GITHUB_BRANCH: string;
  /** Optional API base URL, for GitHub Enterprise or a local fake in tests. Defaults to https://api.github.com. */
  GITHUB_API?: string;
  // secrets
  PRESENTER_PASSWORD: string;
  SESSION_SECRET: string;
  /** Fine-grained PAT with Contents read & write on GITHUB_REPO only. */
  GITHUB_TOKEN: string;
};
