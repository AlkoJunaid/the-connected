import { concepts, core, domains, relations } from "@/data";
import type { DomainId, Glyph, RelationKind } from "@/data";

export interface GraphNode {
  id: string;
  label: string;
  /** 0 centre, 1 domain, 2 main concept, 3 deeper concept */
  level: 0 | 1 | 2 | 3;
  domain: DomainId | null;
  parent: string | null;
  color: string;
  glyph: Glyph;
  category: string;
  description: string;
  why: string;
  application: string;
  kpis: string[];
  aliases: string[];
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  kind: RelationKind | "contains";
  reason: string;
}

export interface Neighbour {
  id: string;
  edge: GraphEdge;
  /** True when the edge points away from the node being asked about. */
  outgoing: boolean;
}

export interface PathStep {
  from: string;
  to: string;
  edge: GraphEdge;
  /** False when the path walks the relationship against its direction. */
  forward: boolean;
}

const domainById = new Map(domains.map((d) => [d.id as string, d]));
const conceptById = new Map(concepts.map((c) => [c.id, c]));

function domainOf(id: string): DomainId {
  let cursor = id;
  for (let i = 0; i < 6; i++) {
    if (domainById.has(cursor)) return cursor as DomainId;
    const next = conceptById.get(cursor)?.parent;
    if (!next) break;
    cursor = next;
  }
  throw new Error(`Concept "${id}" does not lead back to a domain. Check its parent.`);
}

export const nodes: GraphNode[] = [
  {
    id: core.id, label: core.label, level: 0, domain: null, parent: null, color: "#F8FAFC", glyph: "circle",
    category: "The centre", description: core.description, why: core.why, application: core.application, kpis: [], aliases: [],
  },
  ...domains.map((d): GraphNode => ({
    id: d.id, label: d.label, level: 1, domain: d.id, parent: core.id, color: d.color, glyph: d.glyph,
    category: "Domain", description: d.summary, why: d.why, application: d.application, kpis: d.kpis, aliases: [],
  })),
  ...concepts.map((c): GraphNode => {
    const domain = domainById.get(domainOf(c.id))!;
    return {
      id: c.id, label: c.label, level: domainById.has(c.parent) ? 2 : 3, domain: domain.id, parent: c.parent,
      color: domain.color, glyph: domain.glyph, category: c.category, description: c.description, why: c.why,
      application: c.application, kpis: c.kpis, aliases: c.aliases ?? [],
    };
  }),
];

export const nodeById = new Map(nodes.map((n) => [n.id, n]));

export function getNode(id: string): GraphNode {
  const node = nodeById.get(id);
  if (!node) throw new Error(`Unknown node "${id}"`);
  return node;
}

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const written: GraphEdge[] = relations.map((r) => ({ id: `${r.from}>${r.to}`, ...r }));
const writtenPairs = new Set(written.map((e) => pairKey(e.from, e.to)));

// A child already joined to its parent by a written relationship does not need a second line.
const structural: GraphEdge[] = nodes
  .filter((n) => n.parent && !writtenPairs.has(pairKey(n.parent, n.id)))
  .map((n) => {
    const parent = getNode(n.parent!);
    const reason =
      n.level === 1
        ? `${n.label} is one of the seven domains that meet at the centre.`
        : n.level === 2
          ? `${n.label} is one of the main concepts in ${parent.label}.`
          : `${n.label} is a deeper part of ${parent.label}.`;
    return { id: `${parent.id}>${n.id}`, from: parent.id, to: n.id, kind: "contains" as const, reason };
  });

export const edges: GraphEdge[] = [...structural, ...written];
export const edgeByPair = new Map(edges.map((e) => [pairKey(e.from, e.to), e]));

const adjacency = new Map<string, Neighbour[]>(nodes.map((n) => [n.id, []]));
for (const edge of edges) {
  adjacency.get(edge.from)?.push({ id: edge.to, edge, outgoing: true });
  adjacency.get(edge.to)?.push({ id: edge.from, edge, outgoing: false });
}

export const neighbours = (id: string): Neighbour[] => adjacency.get(id) ?? [];
export const degree = (id: string): number => neighbours(id).length;

export const conceptIds = concepts.map((c) => c.id);
export const childrenOf = (id: string): string[] => nodes.filter((n) => n.parent === id).map((n) => n.id);
export const conceptsIn = (domain: string): string[] =>
  nodes.filter((n) => n.domain === domain && n.level > 1).map((n) => n.id);

/** Every set of three concepts that are all connected to one another. */
export const triangles: [string, string, string][] = (() => {
  const result: [string, string, string][] = [];
  const isConcept = (id: string) => getNode(id).level > 1;
  for (const e of edges) {
    if (!isConcept(e.from) || !isConcept(e.to)) continue;
    const [a, b] = e.from < e.to ? [e.from, e.to] : [e.to, e.from];
    const fromB = new Set(neighbours(b).map((n) => n.id));
    for (const { id: c } of neighbours(a)) {
      if (c > b && isConcept(c) && fromB.has(c)) result.push([a, b, c]);
    }
  }
  return result;
})();

/* ── Shortest meaningful path ─────────────────────────────────────────────
   Plain hop counting would route almost everything through a domain, which is
   short and says nothing. Each kind of link has a cost instead, so the route
   prefers relationships that explain something, followed in the direction they
   actually work. */
const KIND_COST: Record<GraphEdge["kind"], number> = {
  drives: 1,
  informs: 1,
  enables: 1.1,
  relates: 2.2,
  contains: 2.4,
};
const AGAINST_DIRECTION = 1.6;
const THROUGH_DOMAIN = 5;

function stepCost(step: Neighbour): number {
  let cost = KIND_COST[step.edge.kind];
  if (!step.outgoing && step.edge.kind !== "relates" && step.edge.kind !== "contains") cost += AGAINST_DIRECTION;
  if (getNode(step.edge.from).level < 2 || getNode(step.edge.to).level < 2) cost += THROUGH_DOMAIN;
  return cost;
}

export function findPath(from: string, to: string): PathStep[] | null {
  if (from === to || !nodeById.has(from) || !nodeById.has(to)) return null;
  const cost = new Map<string, number>([[from, 0]]);
  const via = new Map<string, { previous: string; step: Neighbour }>();
  const open = new Set([from]);
  const done = new Set<string>();

  while (open.size) {
    let current = "";
    let best = Infinity;
    for (const id of open) {
      const c = cost.get(id)!;
      if (c < best) { best = c; current = id; }
    }
    if (current === to) break;
    open.delete(current);
    done.add(current);
    for (const step of neighbours(current)) {
      if (done.has(step.id)) continue;
      const next = best + stepCost(step);
      if (next < (cost.get(step.id) ?? Infinity)) {
        cost.set(step.id, next);
        via.set(step.id, { previous: current, step });
        open.add(step.id);
      }
    }
  }

  if (!via.has(to)) return null;
  const steps: PathStep[] = [];
  for (let cursor = to; cursor !== from; ) {
    const { previous, step } = via.get(cursor)!;
    steps.unshift({ from: previous, to: cursor, edge: step.edge, forward: step.outgoing });
    cursor = previous;
  }
  return steps;
}

/** Concepts two steps away, ranked by how many routes lead to them. */
export function exploreNext(id: string, explored: ReadonlySet<string>, limit = 5): string[] {
  const direct = new Set([id, ...neighbours(id).map((n) => n.id)]);
  const home = getNode(id).domain;
  const score = new Map<string, number>();
  for (const { id: near } of neighbours(id)) {
    if (getNode(near).level < 2) continue;
    for (const { id: far } of neighbours(near)) {
      if (direct.has(far) || getNode(far).level < 2) continue;
      score.set(far, (score.get(far) ?? 0) + 1);
    }
  }
  const rank = (far: string) =>
    score.get(far)! + (getNode(far).domain !== home ? 0.5 : 0) - (explored.has(far) ? 10 : 0);
  return [...score.keys()].sort((a, b) => rank(b) - rank(a) || a.localeCompare(b)).slice(0, limit);
}

const VERBS: Record<GraphEdge["kind"], [string, string]> = {
  drives: ["drives", "is driven by"],
  informs: ["informs", "is informed by"],
  enables: ["enables", "is enabled by"],
  relates: ["relates to", "relates to"],
  contains: ["includes", "is part of"],
};
export const verb = (edge: GraphEdge, outgoing: boolean) => VERBS[edge.kind][outgoing ? 0 : 1];

export function searchConcepts(query: string, limit = 8): GraphNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: [number, GraphNode][] = [];
  for (const node of nodes) {
    if (node.level === 0) continue;
    const label = node.label.toLowerCase();
    const aliases = node.aliases.map((a) => a.toLowerCase());
    let score = 0;
    if (label === q || aliases.includes(q)) score = 100;
    else if (label.startsWith(q)) score = 80;
    else if (label.split(/[\s-]+/).some((w) => w.startsWith(q))) score = 60;
    else if (aliases.some((a) => a.startsWith(q))) score = 50;
    else if (label.includes(q)) score = 40;
    else if (words.every((w) => label.includes(w) || aliases.some((a) => a.includes(w)))) score = 30;
    else if (q.length > 3 && node.description.toLowerCase().includes(q)) score = 10;
    if (score) scored.push([score + Math.min(degree(node.id), 20) / 100, node]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, n]) => n);
}
