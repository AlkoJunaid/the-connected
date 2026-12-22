export type DomainId =
  | "data"
  | "product"
  | "customer"
  | "business"
  | "technology"
  | "design"
  | "growth";

/** Shape used to draw every node in a domain, so colour is never the only cue. */
export type Glyph = "hexagon" | "diamond" | "circle" | "square" | "octagon" | "triangle" | "star";

export interface Domain {
  id: DomainId;
  label: string;
  color: string;
  glyph: Glyph;
  summary: string;
  why: string;
  application: string;
  kpis: string[];
}

export interface Concept {
  /** Unique, URL-safe id. Appears in shared links, so avoid renaming. */
  id: string;
  label: string;
  /** A domain id for a main concept, or a concept id for a deeper level. */
  parent: string;
  /** The finer grouping shown in the panel, e.g. "Customer analytics". */
  category: string;
  description: string;
  why: string;
  application: string;
  kpis: string[];
  /** Extra words the search should match. */
  aliases?: string[];
}

/**
 * drives:   a change in the source causes a change in the target
 * informs:  the source supplies evidence or direction for the target
 * enables:  the target depends on, or is made possible by, the source
 * relates:  two views of the same thing, or a looser association
 */
export type RelationKind = "drives" | "informs" | "enables" | "relates";

export interface Relation {
  from: string;
  to: string;
  kind: RelationKind;
  /** One sentence that defends the relationship. */
  reason: string;
}

export interface Story {
  id: string;
  title: string;
  insight: string;
  /** Concept ids, in order. Each neighbouring pair must be connected. */
  path: string[];
}
