"use client";

import { ChevronDown, Maximize2, Minimize2, Waypoints } from "lucide-react";
import { useState } from "react";
import { exploreNext, getNode, neighbours, verb } from "@/lib/graph";
import { opens, useUniverse } from "@/lib/store";
import { ConnectionRing, CopyLink, GlyphIcon, Section, TextButton } from "../bits";

const FIRST = 6;

export function NodePanel({ id }: { id: string }) {
  const node = getNode(id);
  const explored = useUniverse((s) => s.explored);
  const revealed = useUniverse((s) => s.revealed);
  const opened = useUniverse((s) => [...s.openedBy.values()].includes(id));
  const { select, expand, collapse, setSlot, setPicking, openPanel } = useUniverse.getState();
  const [all, setAll] = useState(false);

  const rank = { drives: 0, enables: 1, informs: 2, relates: 3, contains: 4 };
  const links = [...neighbours(id)].sort((a, b) => rank[a.edge.kind] - rank[b.edge.kind] || Number(b.outgoing) - Number(a.outgoing));
  const shown = all ? links : links.slice(0, FIRST);
  const next = node.level > 1 ? exploreNext(id, explored) : [];
  const more = opens(id).some((x) => !revealed.has(x));

  const trace = () => {
    useUniverse.setState({ path: { from: null, to: null, steps: null, picking: null } });
    setSlot("from", id);
    setPicking("to");
    openPanel("path");
  };

  return (
    <article>
      <header className="flex items-start gap-4">
        <ConnectionRing id={id} />
        <div className="min-w-0 pt-1">
          <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance" data-testid="node-title">{node.label}</h2>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-soft">
            <GlyphIcon node={node} size={12} />
            {node.domain && node.level > 1 ? `${node.category}, in ${getNode(node.domain).label}` : node.category}
          </p>
        </div>
      </header>

      <p className="mt-5 text-base leading-relaxed text-ink">{node.description}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {node.level > 1 && <TextButton onClick={trace}><Waypoints size={15} />Connect to another concept</TextButton>}
        {more && <TextButton onClick={() => expand(id)}><Maximize2 size={15} />Expand branch</TextButton>}
        {!more && opened && node.level > 0 && <TextButton onClick={() => collapse(id)}><Minimize2 size={15} />Collapse branch</TextButton>}
        {node.level > 0 && <CopyLink hash={id} />}
      </div>

      <Section title="Why it matters"><p>{node.why}</p></Section>
      <Section title={node.level ? "Business application" : "Where to begin"}><p>{node.application}</p></Section>
      {node.kpis.length > 0 && (
        <Section title="Related metrics">
          <ul className="flex flex-wrap gap-x-4 gap-y-1">{node.kpis.map((k) => <li key={k} className="border-b border-line pb-0.5 text-ink">{k}</li>)}</ul>
        </Section>
      )}

      <Section title={`Connected concepts (${links.length})`}>
        <ul className="-mx-2">
          {shown.map(({ id: other, edge, outgoing }) => {
            const target = getNode(other);
            return (
              <li key={other}>
                <button type="button" onClick={() => select(other)} className="flex w-full gap-3 rounded px-2 py-2 text-left transition-colors hover:bg-white/6">
                  <span className="pt-1.5"><GlyphIcon node={target} size={12} solid={target.level < 2 || explored.has(other)} /></span>
                  <span>
                    <span className="block text-[15px] text-ink"><span className="text-dim">{verb(edge, outgoing)}</span> {target.label}</span>
                    {edge.kind !== "contains" && <span className="block text-[13px] leading-snug text-soft">{edge.reason}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {links.length > FIRST && (
          <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-soft hover:text-ink">
            <ChevronDown size={15} className={`transition-transform ${all ? "rotate-180" : ""}`} />{all ? "Show fewer" : `Show all ${links.length}`}
          </button>
        )}
      </Section>

      {next.length > 0 && (
        <Section title="Explore next">
          <div className="flex flex-wrap gap-2 pt-1">
            {next.map((x) => <TextButton key={x} onClick={() => select(x)}><GlyphIcon node={getNode(x)} size={11} solid={explored.has(x)} />{getNode(x).label}</TextButton>)}
          </div>
        </Section>
      )}
    </article>
  );
}
