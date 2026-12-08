import type { Room } from "./room";

export type Env = {
  ROOMS: DurableObjectNamespace<Room>;
  ASSETS: Fetcher;
  GITHUB_REPO: string;
  GITHUB_BRANCH: string;
  GITHUB_API?: string;
  PRESENTER_PASSWORD: string;
  SESSION_SECRET: string;
  GITHUB_TOKEN: string;
};
