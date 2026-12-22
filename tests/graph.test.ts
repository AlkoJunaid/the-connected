import { describe, expect, it } from "vitest";
import { concepts, domains, questions, relations, stories } from "@/data";
import { conceptIds, degree, edges, exploreNext, findPath, getNode, neighbours, nodes, pairKey, edgeByPair, searchConcepts } from "@/lib/graph";

describe("knowledge graph", () => {
  it("has at least 100 concepts in seven domains", () => {
    expect(concepts.length).toBeGreaterThanOrEqual(100);
    expect(domains).toHaveLength(7);
  });

  it("uses unique, URL-safe ids", () => {
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length);
    for (const n of nodes) expect(n.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("uses unique labels", () => {
    expect(new Set(nodes.map((n) => n.label.toLowerCase())).size).toBe(nodes.length);
  });

  it("gives every concept complete content", () => {
    for (const c of concepts) {
      for (const text of [c.description, c.why, c.application]) {
        expect(text.length, c.id).toBeGreaterThan(50);
        expect(text.trim(), c.id).toMatch(/\.$/);
      }
      expect(c.kpis.length, c.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("has no broken, duplicate or unexplained relationships", () => {
    const seen = new Set<string>();
    for (const r of relations) {
      expect(() => getNode(r.from)).not.toThrow();
      expect(() => getNode(r.to)).not.toThrow();
      expect(r.from).not.toBe(r.to);
      const key = pairKey(r.from, r.to);
      expect(seen.has(key), `duplicate: ${key}`).toBe(false);
      seen.add(key);
      expect(r.reason.length, key).toBeGreaterThan(30);
      expect(r.reason, key).toMatch(/\.$/);
    }
  });

  it("has no dead ends: each concept has two or more written relationships", () => {
    const thin = conceptIds.filter((id) => neighbours(id).filter((n) => n.edge.kind !== "contains").length < 2);
    expect(thin).toEqual([]);
  });

  it("connects each domain to every other domain", () => {
    const pairs = new Set<string>();
    for (const r of relations) {
      const a = getNode(r.from).domain!, b = getNode(r.to).domain!;
      if (a !== b) pairs.add(pairKey(a, b));
    }
    const missing = domains.flatMap((a, i) => domains.slice(i + 1).map((b) => pairKey(a.id, b.id))).filter((k) => !pairs.has(k));
    expect(missing).toEqual([]);
  });

  it("only tells stories along real connections that cross domains", () => {
    for (const s of stories) {
      for (let i = 1; i < s.path.length; i++) {
        expect(edgeByPair.has(pairKey(s.path[i - 1], s.path[i])), `${s.id}: ${s.path[i - 1]} to ${s.path[i]}`).toBe(true);
      }
      expect(new Set(s.path.map((id) => getNode(id).domain)).size, s.id).toBeGreaterThan(1);
    }
  });
});

describe("connection explorer", () => {
  const ids = (from: string, to: string) => [from, ...findPath(from, to)!.map((s) => s.to)];

  it("answers the question in the brief", () => {
    expect(ids("artificial-intelligence", "customer-retention")).toEqual([
      "artificial-intelligence", "predictive-analytics", "churn", "retention-strategy", "customer-retention",
    ]);
  });

  it("finds a route between every pair of concepts without passing through a domain", () => {
    for (const a of conceptIds) for (const b of conceptIds) {
      if (a >= b) continue;
      const path = findPath(a, b);
      expect(path, `${a} to ${b}`).not.toBeNull();
      expect(path!.every((s) => getNode(s.to).level > 1), `${a} to ${b}`).toBe(true);
    }
  });

  it("answers every suggested question", () => {
    for (const q of questions) {
      const p = ids(q.from, q.to);
      console.log(q.text, p.join(" > "));
      expect(p.length).toBeGreaterThan(2);
    }
  });
});

describe("search and suggestions", () => {
  it("finds concepts by name, abbreviation and American spelling", () => {
    expect(searchConcepts("churn")[0].id).toBe("churn");
    expect(searchConcepts("AI")[0].id).toBe("artificial-intelligence");
    expect(searchConcepts("CLV")[0].id).toBe("customer-lifetime-value");
    expect(searchConcepts("personalization")[0].id).toBe("personalisation");
    expect(searchConcepts("zzzz")).toEqual([]);
  });

  it("always has somewhere to go next", () => {
    for (const id of conceptIds) expect(exploreNext(id, new Set()).length, id).toBeGreaterThan(0);
    expect(edges.length).toBeGreaterThan(200);
    expect(Math.max(...conceptIds.map(degree))).toBeLessThan(30);
  });
});
