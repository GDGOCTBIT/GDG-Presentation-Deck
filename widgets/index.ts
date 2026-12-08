import { gitGraph } from "./git-graph";
import { poll } from "./poll";
import type { Widget } from "./types";

export const widgets: Record<string, Widget> = { "git-graph": gitGraph, poll };
