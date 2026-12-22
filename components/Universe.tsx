"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect } from "react";
import { getNode, neighbours } from "@/lib/graph";
import { useUniverse } from "@/lib/store";
import { Dock, Rail, TopBar } from "./Chrome";
import { DomainList } from "./DomainList";
import { GraphCanvas } from "./GraphCanvas";
import { HistoryList } from "./HistoryList";
import { Intro } from "./Intro";
import { AboutPanel } from "./panels/AboutPanel";
import { DiscoverPanel } from "./panels/DiscoverPanel";
import { NodePanel } from "./panels/NodePanel";
import { PathPanel } from "./panels/PathPanel";
import { SearchDialog } from "./SearchDialog";
import { Stats } from "./Stats";
import { Surface } from "./Surface";

function ActivePanel() {
  const panel = useUniverse((s) => s.panel);
  const selected = useUniverse((s) => s.selected);
  const story = useUniverse((s) => s.story);
  const path = useUniverse((s) => s.path);
  let label = "";
  let key = "";
  let content = null;
  if (panel === "node" && selected) { label = getNode(selected).label; key = selected; content = <NodePanel key={selected} id={selected} />; }
  if (panel === "path") { label = "Find a connection"; key = `path-${path.steps ? `${path.from}-${path.to}` : ""}`; content = <PathPanel />; }
  if (panel === "discover") { label = "Discovery"; key = `story-${story}`; content = <DiscoverPanel />; }
  if (panel === "about") { label = "About"; key = "about"; content = <AboutPanel />; }
  if (panel === "domains") { label = "Domains"; key = "domains"; content = <><h2 className="mb-3 text-2xl font-semibold tracking-[-0.02em]">Domains</h2><DomainList /><div className="mt-5 border-t border-line pt-4 text-[15px]"><Stats /></div></>; }
  if (panel === "history") { label = "Recently explored"; key = "history"; content = <><h2 className="mb-3 text-2xl font-semibold tracking-[-0.02em]">Recently explored</h2><HistoryList /></>; }
  return <AnimatePresence>{content && <Surface key="surface" label={label} contentKey={key}>{content}</Surface>}</AnimatePresence>;
}

function FieldNotice() {
  const notice = useUniverse((s) => s.notice);
  const dismiss = useUniverse((s) => s.dismissNotice);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(dismiss, 5200);
    return () => clearTimeout(timer);
  }, [notice, dismiss]);
  return (
    <div className="pointer-events-none absolute inset-x-4 top-20 z-20 flex justify-center lg:top-6 lg:right-108 lg:left-64" role="status">
      <AnimatePresence mode="wait">
        {notice && (
          <motion.div key={notice.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-sm rounded border border-line bg-surface px-4 py-2.5 text-center">
            <p className="text-sm font-medium">{notice.title}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-soft">{notice.detail}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Hint() {
  const show = useUniverse((s) => s.entered && !s.panel && s.history.length === 0 && s.revealed.size <= 8);
  return (
    <AnimatePresence>
      {show && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 1.6 } }} exit={{ opacity: 0 }} className="on-canvas pointer-events-none absolute inset-x-6 bottom-24 z-10 text-center text-sm text-soft lg:bottom-21 lg:left-64">
          Click any node to explore. Follow the connections to discover something new.
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function Universe() {
  const entered = useUniverse((s) => s.entered);
  const searchOpen = useUniverse((s) => s.searchOpen);
  const selected = useUniverse((s) => s.selected);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useUniverse.getState();
      if (!state.entered) return;
      const typing = (e.target as HTMLElement | null)?.closest("input, textarea");
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); state.setSearch(true); }
      if (e.key === "Escape" && !state.searchOpen) state.clear();
      if (state.panel === "discover" && !typing) {
        if (e.key === "ArrowRight") state.showStory(state.story + 1, false);
        if (e.key === "ArrowLeft") state.showStory(state.story - 1, false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 overflow-hidden bg-void">
        <GraphCanvas />
        {entered && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6 }}>
            <Rail />
            <TopBar />
            <Dock />
          </motion.div>
        )}
        <Hint />
        <FieldNotice />
        {entered && <ActivePanel />}
        <AnimatePresence>{searchOpen && <SearchDialog key="search" />}</AnimatePresence>
        <AnimatePresence>{!entered && <Intro key="intro" />}</AnimatePresence>
        <p className="sr-only" aria-live="polite">{selected ? `${getNode(selected).label} selected. ${neighbours(selected).length} connections.` : ""}</p>
      </div>
    </MotionConfig>
  );
}
