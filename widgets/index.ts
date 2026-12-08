import { ask } from "./ask";
import { embed } from "./embed";
import { gitGraph } from "./git-graph";
import { poll } from "./poll";
import { scene } from "./scene";
import { terminal } from "./terminal";
import { timer } from "./timer";
import type { Widget } from "./types";
import { walkthrough } from "./walkthrough";

export const widgets: Record<string, Widget> = {
  scene,
  "git-graph": gitGraph,
  walkthrough,
  terminal,
  poll,
  ask,
  timer,
  embed,
};
