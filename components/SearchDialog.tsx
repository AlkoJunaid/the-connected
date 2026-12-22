"use client";

import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getNode, searchConcepts } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import { GlyphIcon, IconButton } from "./bits";

const SUGGESTED = ["churn", "artificial-intelligence", "pricing-strategy", "user-experience", "growth-loops"];

export function SearchDialog() {
  const { setSearch, select } = useUniverse.getState();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const before = useRef<Element | null>(null);
  const results = useMemo(() => (query.trim() ? searchConcepts(query) : SUGGESTED.map(getNode)), [query]);

  useEffect(() => {
    before.current = document.activeElement;
    field.current?.focus();
    return () => (before.current as HTMLElement | null)?.focus?.();
  }, []);

  const move = (by: number) => results.length && setActive((active + by + results.length) % results.length);

  return (
    <motion.div className="absolute inset-0 z-50 bg-void/70 px-3 pt-[max(.75rem,env(safe-area-inset-top))] sm:pt-[14vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onPointerDown={(e) => e.target === e.currentTarget && setSearch(false)}>
      <div role="dialog" aria-modal="true" aria-label="Search concepts" className="mx-auto max-w-xl overflow-hidden rounded border border-line bg-[#0b1322] shadow-2xl"
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.stopPropagation(); setSearch(false); }
          if (e.key === "Tab") { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
        }}>
        <div className="flex items-center gap-3 border-b border-line pr-1.5 pl-4">
          <Search size={18} className="text-dim" />
          <input ref={field} value={query} id="search" placeholder="Search concepts" autoComplete="off" spellCheck={false} role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={results[active] ? `result-${results[active].id}` : undefined}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
              if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
              if (e.key === "Enter" && results[active]) { e.preventDefault(); select(results[active].id); }
            }}
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-dim" />
          <IconButton label="Close search" onClick={() => setSearch(false)}><X size={18} /></IconButton>
        </div>
        <ul id="search-results" role="listbox" aria-label="Results" className="scroll-quiet max-h-[56dvh] overflow-y-auto p-1.5">
          {results.map((node, i) => (
            <li key={node.id} id={`result-${node.id}`} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onClick={() => select(node.id)} onPointerMove={() => setActive(i)} className={`flex min-h-12 w-full items-center gap-3 rounded px-3 text-left ${i === active ? "bg-white/8" : ""}`}>
                <GlyphIcon node={node} size={14} />
                <span className="flex-1 text-[15px]">{node.label}</span>
                <span className="text-[13px] text-dim">{node.domain && node.level > 1 ? getNode(node.domain).label : "Domain"}</span>
              </button>
            </li>
          ))}
          {!results.length && <li className="px-3 py-5 text-[15px] text-soft">No concept matches “{query}”. Try a broader word, such as price, data or design.</li>}
        </ul>
      </div>
    </motion.div>
  );
}
