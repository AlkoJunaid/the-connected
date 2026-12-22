import { forceCollide, forceLink, forceSimulation, forceX, forceY } from "d3-force";
import type { SimulationNodeDatum } from "d3-force";
import { domains } from "@/data";
import { childrenOf, edges, getNode, nodes } from "./graph";

export interface Point { x: number; y: number }

interface Body extends SimulationNodeDatum { id: string; tx: number; ty: number; pull: number; r: number }

const DOMAIN_RING = 640;

/**
 * Gives every node a home. Domains sit on a ring, concepts orbit their domain,
 * and connected concepts lean slightly towards each other. The result is the
 * same on every visit, so new data only needs an id and a parent.
 */
export function computeLayout(portrait: boolean): Map<string, Point> {
  const sx = portrait ? 0.86 : 1.3;
  const sy = portrait ? 1.28 : 0.86;
  const bodies: Body[] = [];
  const place = (id: string, x: number, y: number, pull: number, r: number) =>
    bodies.push({ id, x, y, tx: x, ty: y, pull, r });

  place("core", 0, 0, 1, 90);
  domains.forEach((domain, i) => {
    const angle = -Math.PI / 2 + (i / domains.length) * Math.PI * 2;
    const dx = Math.cos(angle) * DOMAIN_RING * sx;
    const dy = Math.sin(angle) * DOMAIN_RING * sy;
    place(domain.id, dx, dy, 1, 74);

    const main = childrenOf(domain.id);
    main.forEach((id, k) => {
      const turn = angle + ((k + 0.5) / main.length) * Math.PI * 2;
      const radius = k % 2 ? 235 : 150;
      const x = dx + Math.cos(turn) * radius;
      const y = dy + Math.sin(turn) * radius;
      place(id, x, y, 0.16, 46);
      childrenOf(id).forEach((child, j) => {
        const spread = turn + (j - 0.5) * 0.5;
        place(child, dx + Math.cos(spread) * 320, dy + Math.sin(spread) * 320, 0.1, 42);
      });
    });
  });

  const links = edges
    .filter((e) => getNode(e.from).level > 1 && getNode(e.to).level > 1)
    .map((e) => ({ source: e.from, target: e.to, near: getNode(e.from).domain === getNode(e.to).domain }));

  forceSimulation(bodies)
    .force("x", forceX<Body>((b) => b.tx).strength((b) => b.pull))
    .force("y", forceY<Body>((b) => b.ty).strength((b) => b.pull))
    .force("collide", forceCollide<Body>((b) => b.r).strength(0.9).iterations(3))
    .force("link", forceLink<Body, (typeof links)[number]>(links).id((b) => b.id)
      .distance((l) => (l.near ? 130 : 420)).strength((l) => (l.near ? 0.03 : 0.006)))
    .stop()
    .tick(220);

  if (bodies.length !== nodes.length) throw new Error("Some nodes have no place in the layout. Check their parents.");
  return new Map(bodies.map((b) => {
    const fixed = b.pull === 1;
    return [b.id, { x: fixed ? b.tx : b.x!, y: fixed ? b.ty : b.y! }];
  }));
}
