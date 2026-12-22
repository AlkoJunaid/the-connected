"use client";

import { Compass, History, Info, Layers, Minus, Plus, RotateCcw, Scan, Search, Shuffle, Waypoints } from "lucide-react";
import type { ReactNode } from "react";
import { concepts } from "@/data";
import { useUniverse } from "@/lib/store";
import type { Panel } from "@/lib/store";
import { IconButton } from "./bits";
import { DomainList } from "./DomainList";
import { HistoryList } from "./HistoryList";
import { Stats } from "./Stats";

/** Desktop: everything about where you are, in one quiet column. */
export function Rail() {
  const { setSearch, openPanel, moveCamera } = useUniverse.getState();
  return (
    <aside className="scroll-quiet on-canvas absolute inset-y-0 left-0 z-20 hidden w-61 flex-col overflow-y-auto bg-linear-to-r from-void from-90% to-transparent py-6 pr-4 pl-6 lg:flex">
      <button type="button" onClick={() => moveCamera({ type: "home" })} title="Back to the whole universe" className="self-start text-[17px] font-semibold tracking-[-0.02em]">The Connected</button>
      <button type="button" onClick={() => setSearch(true)} className="mt-5 flex min-h-10 items-center gap-2.5 rounded border border-line bg-void/60 px-3 text-left text-sm text-dim transition-colors hover:border-white/30 hover:text-soft">
        <Search size={15} /> <span className="flex-1">Search concepts</span> <kbd className="font-sans text-xs text-dim">/</kbd>
      </button>
      <nav aria-label="Domains" className="mt-6"><DomainList /></nav>
      <section aria-label="Recently explored" className="mt-5">
        <h2 className="mb-1.5 text-[13px] font-medium text-dim">Recently explored</h2>
        <HistoryList limit={5} />
      </section>
      <div className="mt-auto pt-6">
        <Stats />
        <button type="button" onClick={() => openPanel("about")} className="mt-4 text-[13px] text-soft underline decoration-white/25 underline-offset-4 hover:text-ink">About this project</button>
      </div>
    </aside>
  );
}

/** Mobile: name and progress on the left, search and domains on the right. */
export function TopBar() {
  const explored = useUniverse((s) => s.explored.size);
  const { setSearch, openPanel, moveCamera } = useUniverse.getState();
  return (
    <header className="on-canvas absolute inset-x-0 top-0 z-20 flex items-center bg-linear-to-b from-void/90 to-transparent pt-[max(.75rem,env(safe-area-inset-top))] pr-2 pb-6 pl-5 lg:hidden">
      <button type="button" onClick={() => moveCamera({ type: "home" })} className="mr-auto text-left">
        <span className="block text-base font-semibold tracking-[-0.02em]">The Connected</span>
        <span className="block text-[13px] text-soft tabular-nums">{explored} of {concepts.length} explored</span>
      </button>
      <IconButton label="Search" onClick={() => setSearch(true)}><Search size={19} /></IconButton>
      <IconButton label="Domains and totals" onClick={() => openPanel("domains")}><Layers size={19} /></IconButton>
      <IconButton label="About" onClick={() => openPanel("about")}><Info size={19} /></IconButton>
    </header>
  );
}

function DockButton({ label, active, onClick, children, mobileOnly }: { label: string; active?: boolean; onClick: () => void; children: ReactNode; mobileOnly?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded px-2 text-xs font-medium transition-colors lg:min-h-10 lg:flex-none lg:flex-row lg:gap-2 lg:px-3.5 lg:text-[13px] ${mobileOnly ? "lg:hidden" : ""} ${active ? "bg-white/10 text-ink" : "text-soft hover:bg-white/6 hover:text-ink"}`}>
      {children}{label}
    </button>
  );
}

export function Dock() {
  const panel = useUniverse((s) => s.panel);
  const { openPanel, random, reset, moveCamera, clear } = useUniverse.getState();
  const toggle = (name: Exclude<Panel, null>) => (panel === name ? clear() : openPanel(name));
  return (
    <div className={`absolute inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-20 flex rounded border border-line bg-surface p-1 transition-transform duration-300 lg:right-auto lg:bottom-6 lg:left-[calc(50%+7rem)] lg:-translate-x-1/2 ${panel ? "xl:-translate-x-[calc(50%+12.5rem)] max-xl:lg:-translate-x-[calc(50%+13rem)]" : ""}`} role="toolbar" aria-label="Explore">
      <DockButton label="Connect" active={panel === "path"} onClick={() => toggle("path")}><Waypoints size={17} /></DockButton>
      <DockButton label="Discover" active={panel === "discover"} onClick={() => toggle("discover")}><Compass size={17} /></DockButton>
      <DockButton label="Random" onClick={random}><Shuffle size={17} /></DockButton>
      <DockButton label="History" active={panel === "history"} onClick={() => toggle("history")} mobileOnly><History size={17} /></DockButton>
      <DockButton label="Reset" onClick={reset}><RotateCcw size={17} /></DockButton>
      <div className="ml-1 hidden border-l border-line pl-1 lg:flex">
        <IconButton label="Zoom out" onClick={() => moveCamera({ type: "zoom", factor: 0.72 })}><Minus size={17} /></IconButton>
        <IconButton label="Zoom in" onClick={() => moveCamera({ type: "zoom", factor: 1.4 })}><Plus size={17} /></IconButton>
        <IconButton label="Show the whole universe" onClick={() => moveCamera({ type: "home" })}><Scan size={17} /></IconButton>
      </div>
    </div>
  );
}
