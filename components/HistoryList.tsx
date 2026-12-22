"use client";

import { getNode } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import { GlyphIcon } from "./bits";

export function HistoryList({ limit = 12 }: { limit?: number }) {
  const history = useUniverse((s) => s.history);
  const selected = useUniverse((s) => s.selected);
  const select = useUniverse((s) => s.select);
  if (!history.length) return <p className="text-[13px] leading-relaxed text-dim">The nodes you open will be listed here.</p>;
  return (
    <ul>
      {history.slice(0, limit).map((id) => {
        const node = getNode(id);
        return (
          <li key={id}>
            <button type="button" onClick={() => select(id)} aria-current={id === selected || undefined}
              className={`flex min-h-11 w-full items-center gap-3 rounded text-left text-[15px] hover:text-white lg:min-h-7 lg:text-[13px] ${id === selected ? "text-ink" : "text-soft"}`}>
              <GlyphIcon node={node} size={11} />
              <span className="truncate">{node.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
