"use client";

import { ArrowDownUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { questions } from "@/data";
import { getNode, searchConcepts } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import type { Slot } from "@/lib/store";
import { CopyLink, GlyphIcon, IconButton } from "../bits";
import { RouteSteps } from "../RouteSteps";

function Picker({ slot, label }: { slot: Slot; label: string }) {
  const value = useUniverse((s) => s.path[slot]);
  const picking = useUniverse((s) => s.path.picking === slot);
  const { setSlot, setPicking } = useUniverse.getState();
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const results = query ? searchConcepts(query, 7).filter((n) => n.level > 1).slice(0, 5) : [];
  const choose = (id: string) => { setQuery(null); setSlot(slot, id); (document.activeElement as HTMLElement | null)?.blur(); };

  useEffect(() => { setQuery(null); }, [value]);

  return (
    <div ref={wrap} className="relative">
      <div className={`flex items-center gap-3 rounded border bg-void/60 px-3 transition-colors ${picking ? "border-cyan/70" : "border-line"}`}>
        <label htmlFor={`pick-${slot}`} className="w-9 text-[13px] text-dim">{label}</label>
        {value && query === null && <GlyphIcon node={getNode(value)} size={13} />}
        <input id={`pick-${slot}`} role="combobox" aria-expanded={results.length > 0} aria-controls={`options-${slot}`} autoComplete="off" spellCheck={false}
          value={query ?? (value ? getNode(value).label : "")} placeholder={picking ? "Type, or tap a node" : "Choose a concept"}
          onFocus={(e) => { setPicking(slot); e.target.select(); }}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node)) setQuery(null); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % Math.max(1, results.length)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + results.length) % Math.max(1, results.length)); }
            if (e.key === "Enter" && results[active]) { e.preventDefault(); choose(results[active].id); }
            if (e.key === "Escape" && query !== null) { e.stopPropagation(); setQuery(null); }
          }}
          className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-dim lg:text-[15px]" />
      </div>
      {query !== null && query.trim() !== "" && (
        <ul id={`options-${slot}`} role="listbox" className="absolute inset-x-0 top-full z-10 mt-1 rounded border border-line bg-[#0b1322] p-1 shadow-2xl">
          {results.map((n, i) => (
            <li key={n.id} role="option" aria-selected={i === active}>
              <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => choose(n.id)} className={`flex min-h-11 w-full items-center gap-3 rounded px-2.5 text-left text-[15px] lg:min-h-9 ${i === active ? "bg-white/8" : "hover:bg-white/5"}`}>
                <GlyphIcon node={n} size={12} />{n.label}
              </button>
            </li>
          ))}
          {!results.length && <li className="px-2.5 py-2.5 text-sm text-soft">No concept matches that. Try another word.</li>}
        </ul>
      )}
    </div>
  );
}

export function PathPanel() {
  const path = useUniverse((s) => s.path);
  const { swapPath, setPath } = useUniverse.getState();
  const ids = path.steps && path.from ? [path.from, ...path.steps.map((s) => s.to)] : null;
  const domains = ids ? new Set(ids.map((id) => getNode(id).domain)).size : 0;
  return (
    <div>
      <h2 className="text-2xl font-semibold tracking-[-0.02em]">Find a connection</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-soft">Choose two concepts to see the shortest path that explains how one reaches the other.</p>
      <div className="mt-5 flex items-center gap-1">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Picker slot="from" label="From" />
          <Picker slot="to" label="To" />
        </div>
        <IconButton label="Swap direction" onClick={swapPath} disabled={!path.from && !path.to}><ArrowDownUp size={17} /></IconButton>
      </div>

      {ids && (
        <div className="mt-6" aria-live="polite">
          <p className="mb-3 text-[15px] text-soft">{ids.length - 1} {ids.length === 2 ? "step" : "steps"} across {domains} {domains === 1 ? "domain" : "domains"}</p>
          <RouteSteps ids={ids} />
          <div className="mt-4"><CopyLink hash={`${path.from}--${path.to}`} /></div>
        </div>
      )}

      <h3 className="mt-7 text-[13px] font-medium text-dim">{ids ? "Try another question" : "Or start with a question"}</h3>
      <ul className="mt-1 -mx-2">
        {questions.filter((q) => q.from !== path.from || q.to !== path.to).map((q) => (
          <li key={q.text}><button type="button" onClick={() => setPath(q.from, q.to)} className="min-h-10 w-full rounded px-2 py-2 text-left text-[15px] text-ink hover:bg-white/6">{q.text}</button></li>
        ))}
      </ul>
    </div>
  );
}
