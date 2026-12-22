"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { GLYPHS } from "@/lib/glyph";
import { getNode, neighbours } from "@/lib/graph";
import type { GraphNode } from "@/lib/graph";

export function GlyphIcon({ node, size = 12, solid = true }: { node: Pick<GraphNode, "glyph" | "color">; size?: number; solid?: boolean }) {
  const points = GLYPHS[node.glyph];
  const paint = { fill: node.color, fillOpacity: solid ? 1 : 0.15, stroke: node.color, strokeWidth: 0.25 };
  return (
    <svg width={size} height={size} viewBox="-1.45 -1.45 2.9 2.9" aria-hidden className="shrink-0">
      {points ? <polygon points={points.map((p) => p.join(",")).join(" ")} {...paint} /> : <circle r={1} {...paint} />}
    </svg>
  );
}

/** One segment per connection, coloured by the domain it leads to. */
export function ConnectionRing({ id }: { id: string }) {
  const list = neighbours(id).map((n) => getNode(n.id).color).sort();
  const gap = Math.min(0.09, ((Math.PI * 2) / list.length) * 0.25);
  const at = (a: number) => `${(Math.cos(a) * 27).toFixed(2)} ${(Math.sin(a) * 27).toFixed(2)}`;
  return (
    <div className="relative size-16 shrink-0" role="img" aria-label={`${list.length} connections`}>
      <svg viewBox="-32 -32 64 64" className="size-full" aria-hidden>
        {list.map((color, i) => {
          const a = -Math.PI / 2 + (i / list.length) * Math.PI * 2 + gap;
          const b = -Math.PI / 2 + ((i + 1) / list.length) * Math.PI * 2 - gap;
          return <path key={i} d={`M ${at(a)} A 27 27 0 ${b - a > Math.PI ? 1 : 0} 1 ${at(b)}`} fill="none" stroke={color} strokeWidth={3.5} />;
        })}
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xl font-semibold tabular-nums">{list.length}</span>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="text-[13px] font-medium text-dim">{title}</h3>
      <div className="mt-1.5 text-[15px] leading-relaxed text-soft">{children}</div>
    </section>
  );
}

export function TextButton({ children, onClick, active, label }: { children: ReactNode; onClick: () => void; active?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={active}
      className={`inline-flex min-h-10 items-center gap-2 rounded border px-3 text-[13px] font-medium transition-colors ${active ? "border-cyan/60 bg-cyan/10 text-ink" : "border-line text-soft hover:border-white/30 hover:text-ink"}`}>
      {children}
    </button>
  );
}

export function IconButton({ children, onClick, label, disabled }: { children: ReactNode; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} disabled={disabled}
      className="grid size-10 shrink-0 place-items-center rounded text-soft transition-colors hover:bg-white/8 hover:text-ink disabled:opacity-40">
      {children}
    </button>
  );
}

export function CopyLink({ hash }: { hash: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${hash}`);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <TextButton onClick={copy}>
      {state === "copied" ? <Check size={15} /> : <Link2 size={15} />}
      <span aria-live="polite">{state === "copied" ? "Link copied" : state === "failed" ? "Copy it from the address bar" : "Copy link"}</span>
    </TextButton>
  );
}
