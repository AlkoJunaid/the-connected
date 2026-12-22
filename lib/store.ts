"use client";

import { create } from "zustand";
import { domains, stories } from "@/data";
import type { DomainId } from "@/data";
import { conceptIds, conceptsIn, findPath, getNode, neighbours, nodeById, pairKey, triangles } from "./graph";
import type { PathStep } from "./graph";

export type Panel = "node" | "path" | "discover" | "about" | "domains" | "history" | null;
export type Slot = "from" | "to";

export interface Notice { id: number; title: string; detail: string }

/** A request for the camera. The canvas acts on it whenever `id` changes. */
export interface CameraRequest { id: number; type: "home" | "frame" | "zoom"; ids?: string[]; anchor?: string; factor?: number }

interface UniverseState {
  entered: boolean;
  panel: Panel;
  searchOpen: boolean;
  selected: string | null;
  revealed: ReadonlySet<string>;
  /** Remembers which node opened which, so a branch can be closed again. */
  openedBy: ReadonlyMap<string, string>;
  explored: ReadonlySet<string>;
  history: string[];
  hiddenDomains: ReadonlySet<DomainId>;
  path: { from: string | null; to: string | null; steps: PathStep[] | null; picking: Slot | null };
  story: number;
  storyPlaying: boolean;
  fields: number;
  notice: Notice | null;
  camera: CameraRequest;
  epoch: number;

  enter: (hash?: string) => void;
  select: (id: string) => void;
  /** What a click on the canvas does: explore, pick for a path, or toggle a branch. */
  tap: (id: string) => void;
  clear: () => void;
  expand: (id: string) => void;
  collapse: (id: string) => void;
  revealAll: () => void;
  collapseAll: () => void;
  toggleDomain: (id: DomainId) => void;
  openPanel: (panel: Panel) => void;
  setSearch: (open: boolean) => void;
  setSlot: (slot: Slot, id: string | null) => void;
  setPicking: (slot: Slot | null) => void;
  setPath: (from: string, to: string) => void;
  swapPath: () => void;
  showStory: (index: number, playing?: boolean) => void;
  setPlaying: (playing: boolean) => void;
  random: () => void;
  moveCamera: (request: Omit<CameraRequest, "id">) => void;
  dismissNotice: () => void;
  reset: () => void;
}

const START = new Set<string>(["core", ...domains.map((d) => d.id)]);

const fresh = () => ({
  panel: null as Panel,
  searchOpen: false,
  selected: null,
  revealed: new Set(START) as ReadonlySet<string>,
  openedBy: new Map<string, string>() as ReadonlyMap<string, string>,
  explored: new Set<string>() as ReadonlySet<string>,
  history: [] as string[],
  hiddenDomains: new Set<DomainId>() as ReadonlySet<DomainId>,
  path: { from: null, to: null, steps: null, picking: null },
  story: 0,
  storyPlaying: false,
  fields: 0,
  notice: null,
});

/** The ids a click on this node would open. */
export function opens(id: string): string[] {
  const node = getNode(id);
  return neighbours(id)
    .map((n) => n.id)
    .filter((other) => {
      const level = getNode(other).level;
      if (node.level === 0) return level === 1;
      if (node.level === 1) return level === 2;
      return level > 1;
    });
}

function branch(id: string, openedBy: ReadonlyMap<string, string>): Set<string> {
  const found = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const current = queue.pop()!;
    for (const [child, opener] of openedBy) {
      if (opener === current && !found.has(child) && child !== id) { found.add(child); queue.push(child); }
    }
  }
  return found;
}

function reveal(state: UniverseState, ids: Iterable<string>, opener: string) {
  const revealed = new Set(state.revealed);
  const openedBy = new Map(state.openedBy);
  for (const id of ids) {
    if (revealed.has(id)) continue;
    revealed.add(id);
    openedBy.set(id, opener);
  }
  return { revealed, openedBy };
}

function withVisibleDomains(state: UniverseState, ids: Iterable<string>) {
  const hidden = new Set(state.hiddenDomains);
  for (const id of ids) {
    const domain = getNode(id).domain;
    if (domain) hidden.delete(domain);
  }
  return hidden;
}

export const isVisible = (s: Pick<UniverseState, "revealed" | "hiddenDomains">, id: string) => {
  const domain = nodeById.get(id)?.domain;
  return s.revealed.has(id) && !(domain && s.hiddenDomains.has(domain));
};

function setHash(value: string) {
  if (typeof window === "undefined") return;
  try {
    window.history.replaceState(null, "", value ? `#${value}` : window.location.pathname + window.location.search);
  } catch {
    // Some embedded viewers do not allow it. Shared links are a convenience only.
  }
}

let ticket = 0;
const shot = (request: Omit<CameraRequest, "id">): CameraRequest => ({ id: ++ticket, ...request });

export const useUniverse = create<UniverseState>()((set, get) => ({
  entered: false,
  camera: { id: 0, type: "home" },
  epoch: 0,
  ...fresh(),

  enter: (hash) => {
    set({ entered: true });
    if (!hash) return;
    const [from, to] = hash.split("--");
    if (to && nodeById.has(from) && nodeById.has(to)) get().setPath(from, to);
    else if (nodeById.has(from)) get().select(from);
  },

  select: (id) => {
    const state = get();
    const node = getNode(id);
    const first = node.level > 1 && !state.explored.has(id);
    const opener = state.selected && state.selected !== id ? state.selected : node.parent ?? "core";
    const self = reveal(state, [id], opener);
    const next = reveal({ ...state, ...self }, opens(id), id);

    const explored = first ? new Set(state.explored).add(id) : state.explored;
    let { fields, notice } = state;
    if (first) {
      const closed = triangles.filter((t) => t.includes(id) && t.every((x) => explored.has(x)));
      fields += closed.length;
      if (closed.length) {
        const [a, b, c] = closed[0].map((x) => getNode(x).label);
        notice = {
          id: ++ticket,
          title: closed.length > 1 ? `${closed.length} fields closed` : state.fields === 0 ? "You closed your first field" : "Field closed",
          detail: closed.length > 1 ? `${node.label} completes ${closed.length} groups of three connected concepts.` : `${a}, ${b} and ${c} are all connected to each other.`,
        };
      }
    }

    set({
      ...next,
      selected: id,
      explored,
      fields,
      notice,
      hiddenDomains: withVisibleDomains(state, [id]),
      history: node.level > 0 ? [id, ...state.history.filter((h) => h !== id)].slice(0, 12) : state.history,
      panel: "node",
      searchOpen: false,
      storyPlaying: false,
      camera: shot({ type: "frame", anchor: id, ids: [id, ...opens(id)] }),
    });
    setHash(id === "core" ? "" : id);
  },

  tap: (id) => {
    const { path, panel, selected, openedBy, select, setSlot } = get();
    if (panel === "path" && path.picking && getNode(id).level > 1) return setSlot(path.picking, id);
    if (panel === "node" && selected === id && branch(id, openedBy).size) return get().collapse(id);
    if (panel === "path" && path.picking && getNode(id).level === 1) return get().expand(id);
    select(id);
  },

  clear: () => {
    set({ selected: null, panel: null, storyPlaying: false, path: { ...get().path, picking: null } });
    setHash("");
  },

  expand: (id) => {
    const state = get();
    set({ ...reveal(state, opens(id), id), camera: shot({ type: "frame", anchor: id, ids: [id, ...opens(id)] }) });
  },

  collapse: (id) => {
    const state = get();
    const closing = branch(id, state.openedBy);
    const node = getNode(id);
    if (node.level === 1) for (const c of conceptsIn(id)) closing.add(c);
    for (const keep of START) closing.delete(keep);
    set({
      revealed: new Set([...state.revealed].filter((x) => !closing.has(x))),
      openedBy: new Map([...state.openedBy].filter(([x]) => !closing.has(x))),
    });
  },

  revealAll: () => {
    const state = get();
    const revealed = new Set(state.revealed);
    const openedBy = new Map(state.openedBy);
    for (const id of conceptIds) {
      if (revealed.has(id)) continue;
      revealed.add(id);
      openedBy.set(id, getNode(id).parent!);
    }
    set({ revealed, openedBy, hiddenDomains: new Set(), camera: shot({ type: "home" }) });
  },

  collapseAll: () => {
    set({ revealed: new Set(START), openedBy: new Map(), selected: null, panel: get().panel === "domains" ? "domains" : null, camera: shot({ type: "home" }) });
    setHash("");
  },

  toggleDomain: (id) => {
    const hidden = new Set(get().hiddenDomains);
    if (!hidden.delete(id)) hidden.add(id);
    const { selected, panel } = get();
    const lost = selected && getNode(selected).domain === id && hidden.has(id);
    set({ hiddenDomains: hidden, ...(lost ? { selected: null, panel: panel === "node" ? null : panel } : {}) });
  },

  openPanel: (panel) => {
    if (panel === "discover") return get().showStory(get().story, true);
    const path = get().path;
    set({
      panel,
      storyPlaying: false,
      ...(panel === "path" ? { path: { ...path, picking: !path.from ? "from" : !path.to ? "to" : null } } : {}),
    });
    if (panel === "path" && path.steps) set({ camera: shot({ type: "frame", ids: [path.from!, ...path.steps.map((s) => s.to)] }) });
  },

  setSearch: (searchOpen) => set({ searchOpen }),
  setPicking: (picking) => set({ path: { ...get().path, picking } }),

  setSlot: (slot, id) => {
    const path = { ...get().path, [slot]: id, steps: null as PathStep[] | null };
    if (path.from && path.to && path.from !== path.to) return get().setPath(path.from, path.to);
    path.picking = !path.from ? "from" : !path.to || path.from === path.to ? "to" : null;
    if (path.from === path.to) path.to = null;
    set({ path, panel: "path" });
  },

  setPath: (from, to) => {
    const steps = findPath(from, to);
    const ids = steps ? [from, ...steps.map((s) => s.to)] : [from, to];
    const state = get();
    set({
      ...reveal(state, ids, getNode(from).parent ?? "core"),
      hiddenDomains: withVisibleDomains(state, ids),
      path: { from, to, steps, picking: null },
      panel: "path",
      searchOpen: false,
      storyPlaying: false,
      camera: shot({ type: "frame", ids }),
    });
    setHash(`${from}--${to}`);
  },

  swapPath: () => {
    const { from, to } = get().path;
    if (from && to) get().setPath(to, from);
    else set({ path: { ...get().path, from: to, to: from, picking: to ? "to" : "from" } });
  },

  showStory: (index, playing) => {
    const story = (index + stories.length) % stories.length;
    const ids = stories[story].path;
    const state = get();
    set({
      ...reveal(state, ids, getNode(ids[0]).parent ?? "core"),
      hiddenDomains: withVisibleDomains(state, ids),
      story,
      storyPlaying: playing ?? state.storyPlaying,
      panel: "discover",
      camera: shot({ type: "frame", ids }),
    });
  },

  setPlaying: (storyPlaying) => set({ storyPlaying }),

  random: () => {
    const { explored, selected, select } = get();
    const fresh = conceptIds.filter((id) => !explored.has(id) && id !== selected);
    const pool = fresh.length ? fresh : conceptIds.filter((id) => id !== selected);
    select(pool[Math.floor(Math.random() * pool.length)]);
  },

  moveCamera: (request) => set({ camera: shot(request) }),
  dismissNotice: () => set({ notice: null }),

  reset: () => {
    set({ ...fresh(), epoch: get().epoch + 1, camera: shot({ type: "home" }) });
    setHash("");
  },
}));

/** What the canvas should light up right now. */
export interface Focus { nodes: ReadonlySet<string>; pairs: ReadonlySet<string>; near: ReadonlySet<string>; mode: "node" | "route" }

export function focusOf(s: UniverseState, hovered: string | null): Focus | null {
  const route =
    s.panel === "path" && s.path.steps && s.path.from
      ? [s.path.from, ...s.path.steps.map((x) => x.to)]
      : s.panel === "discover"
        ? stories[s.story].path
        : null;
  if (route) {
    const pairs = new Set<string>();
    for (let i = 1; i < route.length; i++) pairs.add(pairKey(route[i - 1], route[i]));
    return { nodes: new Set(route), pairs, near: new Set(), mode: "route" };
  }
  const centre = s.selected ?? hovered;
  if (!centre) return null;
  const direct = neighbours(centre).map((n) => n.id);
  const nodes = new Set([centre, ...direct]);
  const near = new Set<string>();
  for (const id of direct) {
    if (getNode(id).level < 2) continue;
    for (const n of neighbours(id)) if (!nodes.has(n.id) && getNode(n.id).level > 1) near.add(n.id);
  }
  return { nodes, pairs: new Set(direct.map((id) => pairKey(centre, id))), near, mode: "node" };
}
