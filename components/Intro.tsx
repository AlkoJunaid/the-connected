"use client";

import { motion } from "framer-motion";
import { useUniverse } from "@/lib/store";

export function Intro() {
  const enter = useUniverse((s) => s.enter);
  const go = () => enter(typeof window === "undefined" ? undefined : decodeURIComponent(window.location.hash.slice(1)) || undefined);
  return (
    <motion.main
      className="absolute inset-0 z-40 grid place-items-center overflow-y-auto px-6 py-10 text-center"
      style={{ background: "radial-gradient(ellipse 60% 55% at 50% 50%, rgb(8 13 24 / .86), rgb(8 13 24 / .5) 60%, rgb(8 13 24 / 0))" }}
      exit={{ opacity: 0, scale: 1.12 }}
      transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="flex max-w-5xl flex-col items-center">
        <h1 className="text-[clamp(2.4rem,9.6vw,6.25rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance">
          THE CONNECTED
        </h1>
        <p className="mt-7 text-[clamp(1.1rem,2.6vw,1.5rem)] leading-snug text-ink text-balance">
          Everything is connected. The interesting part is discovering how.
        </p>
        <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-soft text-balance">
          An interactive exploration of data, technology, product thinking, customer behaviour and business strategy.
        </p>
        <button type="button" onClick={go}
          className="mt-10 min-h-13 rounded bg-ink px-8 text-[15px] font-semibold tracking-[0.06em] text-void transition-colors hover:bg-cyan focus-visible:outline-offset-4">
          ENTER THE UNIVERSE
        </button>
        <p className="mt-6 max-w-[40ch] text-sm leading-relaxed text-soft">
          Click any node to explore. Follow the connections to discover something new.
        </p>
      </div>
    </motion.main>
  );
}
