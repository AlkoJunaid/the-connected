"use client";

import { Eye, EyeOff } from "lucide-react";
import { domains } from "@/data";
import { conceptsIn, getNode } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import { GlyphIcon } from "./bits";

export function DomainList() {
  const hidden = useUniverse((s) => s.hiddenDomains);
  const explored = useUniverse((s) => s.explored);
  const revealed = useUniverse((s) => s.revealed);
  const { select, toggleDomain, revealAll, collapseAll } = useUniverse.getState();
  return (
    <div>
      <ul>
        {domains.map((d) => {
          const ids = conceptsIn(d.id);
          const seen = ids.filter((id) => explored.has(id)).length;
          const off = hidden.has(d.id);
          return (
            <li key={d.id} className="group flex items-center">
              <button type="button" onClick={() => select(d.id)} className={`flex min-h-11 flex-1 items-center gap-3 rounded text-left text-[15px] transition-colors hover:text-white lg:min-h-8 lg:text-sm ${off ? "text-dim/60" : "text-ink"}`}>
                <GlyphIcon node={getNode(d.id)} size={14} solid={!off} />
                <span className="flex-1">{d.label}</span>
                <span className="text-[13px] text-dim tabular-nums" aria-label={`${seen} of ${ids.length} explored`}>{seen}/{ids.length}</span>
              </button>
              <button type="button" onClick={() => toggleDomain(d.id)} aria-pressed={!off} aria-label={off ? `Show ${d.label}` : `Hide ${d.label}`} title={off ? `Show ${d.label}` : `Hide ${d.label}`}
                className="ml-1 grid size-11 place-items-center rounded text-dim transition-colors hover:text-ink lg:size-8">
                {off ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex gap-4 text-[13px]">
        <button type="button" onClick={revealAll} className="min-h-10 text-soft underline decoration-white/25 underline-offset-4 hover:text-ink lg:min-h-8">Open everything</button>
        <button type="button" onClick={collapseAll} disabled={revealed.size <= 8} className="min-h-10 text-soft underline decoration-white/25 underline-offset-4 hover:text-ink disabled:opacity-40 lg:min-h-8">Close all</button>
      </div>
    </div>
  );
}
