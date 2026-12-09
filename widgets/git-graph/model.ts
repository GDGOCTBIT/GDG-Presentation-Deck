export type Commit = { id: number; label: string; parents: number[]; lane: string };
export type State = { commits: Commit[]; branches: Record<string, number>; head: string };

export const empty = (): State => ({ commits: [], branches: {}, head: "main" });

function ancestors(s: State, id: number): Set<number> {
  const seen = new Set<number>();
  const stack = [id];
  while (stack.length) {
    const i = stack.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    stack.push(...s.commits.find((c) => c.id === i)!.parents);
  }
  return seen;
}

export function apply(prev: State, input: string): State {
  const s = structuredClone(prev);
  const [verb, ...args] = input
    .trim()
    .replace(/^git\s+/, "")
    .split(/\s+/);
  const tip = s.branches[s.head] as number | undefined;

  const add = (label: (id: number) => string, parents: number[]) => {
    const id = s.commits.length + 1;
    s.commits.push({ id, label: label(id), parents, lane: s.head });
    s.branches[s.head] = id;
  };
  const need = (name: string | undefined) => {
    const id = name === undefined ? undefined : (s.branches[name] as number | undefined);
    if (id === undefined) throw new Error(`unknown branch '${name ?? ""}'`);
    return id;
  };
  const create = (name: string | undefined) => {
    if (!name) throw new Error("branch needs a name");
    if (name in s.branches) throw new Error(`branch '${name}' already exists`);
    if (tip === undefined) throw new Error("make a commit first");
    s.branches[name] = tip;
  };

  switch (verb) {
    case "commit":
      add((id) => `C${id}`, tip === undefined ? [] : [tip]);
      return s;
    case "branch":
      if (args[0] !== "-d") {
        create(args[0]);
        return s;
      }
      need(args[1]);
      if (args[1] === s.head) throw new Error(`can't delete '${args[1]}': you're on it`);
      delete s.branches[args[1]!];
      return s;
    case "checkout":
      if (args[0] === "-b") {
        create(args[1]);
        s.head = args[1]!;
      } else {
        need(args[0]);
        s.head = args[0]!;
      }
      return s;
    case "merge": {
      // --no-ff always records a merge commit, as GitHub's merge button and Git Flow do.
      const noFf = args[0] === "--no-ff";
      const other = need(noFf ? args[1] : args[0]);
      if (tip === undefined) throw new Error("nothing to merge into");
      if (ancestors(s, tip).has(other)) return s;
      if (!noFf && ancestors(s, other).has(tip)) {
        s.branches[s.head] = other;
        return s;
      }
      add((id) => `M${id}`, [tip, other]);
      return s;
    }
    case "rebase": {
      const onto = need(args[0]);
      if (tip === undefined) throw new Error("nothing to rebase");
      if (ancestors(s, onto).has(tip)) {
        s.branches[s.head] = onto;
        return s;
      }
      const base = ancestors(s, onto);
      const mine = ancestors(s, tip);
      const replay = s.commits.filter((c) => mine.has(c.id) && !base.has(c.id));
      let parent = onto;
      for (const c of replay) {
        if (c.parents[0] === parent) {
          parent = c.id;
          continue;
        }
        add(() => `${c.label}'`, [parent]);
        parent = s.branches[s.head]!;
      }
      s.branches[s.head] = parent;
      return s;
    }
    default:
      throw new Error(`unknown command '${verb}'`);
  }
}

export const stateAt = (commands: string[], step: number): State => commands.slice(0, step).reduce(apply, empty());

export type Layout = {
  pos: Map<number, { x: number; y: number; lane: number }>;
  ghosts: Set<number>;
  lanes: number;
  columns: number;
};

export function layout(s: State, gap = 70): Layout {
  const lanes: string[] = [];
  const depth = new Map<number, number>();
  const laneLast = new Map<string, number>();
  const pos: Layout["pos"] = new Map();
  let columns = 0;

  for (const c of s.commits) {
    if (!lanes.includes(c.lane)) lanes.push(c.lane);
    const d = Math.max(-1, ...c.parents.map((p) => depth.get(p)!), laneLast.get(c.lane) ?? -1) + 1;
    depth.set(c.id, d);
    laneLast.set(c.lane, d);
    columns = Math.max(columns, d + 1);
    const lane = lanes.indexOf(c.lane);
    pos.set(c.id, { x: d * gap, y: lane * gap, lane });
  }

  const live = new Set<number>();
  for (const id of Object.values(s.branches)) for (const i of ancestors(s, id)) live.add(i);
  const ghosts = new Set(s.commits.filter((c) => !live.has(c.id)).map((c) => c.id));
  return { pos, ghosts, lanes: lanes.length, columns };
}
