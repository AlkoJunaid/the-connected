"use client";

import { edgeByPair, getNode, pairKey, verb } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import { GlyphIcon } from "./bits";

/** A route written out as a chain, with the reason for every step. */
export function RouteSteps({ ids }: { ids: string[] }) {
  const select = useUniverse((s) => s.select);
  return (
    <ol data-testid="route">
      {ids.map((id, i) => {
        const node = getNode(id);
        const next = ids[i + 1];
        const edge = next ? edgeByPair.get(pairKey(id, next)) : undefined;
        return (
          <li key={id}>
            <button type="button" onClick={() => select(id)} className="-ml-2 flex min-h-9 items-center gap-3 rounded px-2 text-left text-base font-medium hover:bg-white/6">
              <GlyphIcon node={node} size={14} />{node.label}
            </button>
            {edge && next && (
              <div className="ml-[6px] border-l-2 py-1 pb-2.5 pl-[19px] text-sm leading-snug" style={{ borderImage: `linear-gradient(${node.color}, ${getNode(next).color}) 1` }}>
                <span className="text-dim">{verb(edge, edge.from === id)}</span>
                <p className="mt-0.5 text-soft">{edge.reason}</p>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
