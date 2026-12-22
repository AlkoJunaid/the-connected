"use client";

import { motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useUniverse } from "@/lib/store";
import { IconButton } from "./bits";
import { useDesktop } from "./useDesktop";

/** A side panel on large screens. A sheet that can be pulled up or away on phones. */
export function Surface({ label, contentKey, children }: { label: string; contentKey: string; children: ReactNode }) {
  const desktop = useDesktop();
  const clear = useUniverse((s) => s.clear);
  const [tall, setTall] = useState(false);
  const drag = useDragControls();
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [contentKey]);

  const body = <div ref={scroller} className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-5 pb-8 sm:px-6">{children}</div>;

  if (desktop)
    return (
      <motion.section aria-label={label} className="absolute inset-y-0 right-0 z-30 flex w-100 flex-col border-l border-line bg-surface backdrop-blur-md" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
        <div className="flex justify-end px-3 pt-3"><IconButton label="Close panel" onClick={clear}><X size={18} /></IconButton></div>
        {body}
      </motion.section>
    );

  return (
    <motion.section aria-label={label} className="absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-xl border-t border-line bg-[#0a111f] pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgb(0_0_0/.5)]"
      initial={{ y: "100%", height: "48dvh" }} animate={{ y: 0, height: tall ? "90dvh" : "48dvh" }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 34, stiffness: 340 }}
      drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.5}
      onDragEnd={(_, info) => {
        const push = info.offset.y + info.velocity.y * 0.15;
        if (push < -40) setTall(true);
        else if (push > 40) { if (tall) setTall(false); else clear(); }
      }}>
      <div className="flex touch-none items-center pr-2 pl-12" onPointerDown={(e) => drag.start(e)}>
        <button type="button" onClick={() => setTall(!tall)} aria-label={tall ? "Make panel smaller" : "Make panel taller"} aria-expanded={tall} className="mx-auto grid h-11 w-24 place-items-center">
          <span className="h-1 w-10 rounded-full bg-white/30" />
        </button>
        <IconButton label="Close panel" onClick={clear}><X size={18} /></IconButton>
      </div>
      {body}
    </motion.section>
  );
}
