"use client";

import cytoscape from "cytoscape";
import type { Core } from "cytoscape";
import { useEffect, useRef, useState } from "react";
import { nodes, getNode, verb } from "@/lib/graph";
import type { GraphEdge } from "@/lib/graph";
import { computeLayout } from "@/lib/layout";
import { Scene } from "@/lib/scene";
import { isVisible, useUniverse } from "@/lib/store";
import type { CameraRequest } from "@/lib/store";

interface Tip { x: number; y: number; edge: GraphEdge }

/** The part of the screen that no panel is covering. */
function clearArea(width: number, height: number) {
  const open = useUniverse.getState().panel !== null;
  if (width >= 1024) return { left: 264, right: open ? 432 : 32, top: 24, bottom: 124 };
  return { left: 20, right: 20, top: 84, bottom: open ? height * 0.48 + 26 : 96 };
}

export function GraphCanvas() {
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    const box = surface.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const homes = computeLayout(box.clientHeight > box.clientWidth);
    const cy: Core = cytoscape({
      container: box,
      elements: nodes.map((n) => ({ data: { id: n.id }, position: { ...homes.get(n.id)! } })),
      layout: { name: "preset" },
      // Cytoscape handles touch, dragging and the viewport. Scene does the painting.
      style: [{ selector: "node", style: { opacity: 0, width: 40, height: 40, "overlay-opacity": 0 } }],
      minZoom: 0.14,
      maxZoom: 2.6,
      boxSelectionEnabled: false,
      autounselectify: true,
    });
    const scene = new Scene(canvas.current!, cy, homes, reduced.matches);
    const get = useUniverse.getState;

    // ── Camera ──────────────────────────────────────────────────────────
    const view = (ids: string[], anchor?: string, limits = { min: 0.1, max: 1.2 }) => {
      const width = box.clientWidth, height = box.clientHeight;
      const area = clearArea(width, height);
      const points = ids.map((id) => cy.getElementById(id).position());
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
      const pad = 70;
      const bw = Math.max(...xs) - Math.min(...xs) + pad * 2, bh = Math.max(...ys) - Math.min(...ys) + pad * 2;
      const w = width - area.left - area.right, h = height - area.top - area.bottom;
      const fit = Math.min(w / bw, h / bh);
      const zoom = Math.max(limits.min, Math.min(limits.max, fit));
      const middle = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
      const centre = { ...middle };
      if (fit < limits.min && anchor) {
        // Too much to fit. Lean towards the neighbours, but keep the chosen node well inside the view.
        const at = cy.getElementById(anchor).position();
        const reach = { x: (w / zoom) * 0.28, y: (h / zoom) * 0.24 };
        centre.x = at.x + Math.max(-reach.x, Math.min(reach.x, middle.x - at.x));
        centre.y = at.y + Math.max(-reach.y, Math.min(reach.y, middle.y - at.y));
      }
      return { zoom, pan: { x: area.left + w / 2 - centre.x * zoom, y: area.top + h / 2 - centre.y * zoom } };
    };
    const everyDomain = nodes.filter((n) => n.level < 2).map((n) => n.id);
    const home = () => view(isAllOpen() ? nodes.map((n) => n.id) : everyDomain);
    const isAllOpen = () => get().revealed.size > nodes.length * 0.6;

    const go = (target: { zoom: number; pan: { x: number; y: number } }, duration: number) => {
      cy.stop();
      if (reduced.matches) { cy.viewport(target); scene.wake(); return; }
      scene.wake(duration + 200);
      cy.animate(target, { duration, easing: "ease-in-out-cubic" });
    };
    const act = (request: CameraRequest) => {
      const desktop = box.clientWidth >= 1024;
      if (request.type === "home") go(home(), 800);
      if (request.type === "frame" && request.ids?.length)
        go(view(request.ids, request.anchor, request.anchor ? { min: desktop ? 0.72 : 0.56, max: 1.15 } : { min: 0.16, max: 1.15 }), 750);
      if (request.type === "zoom" && request.factor) {
        const area = clearArea(box.clientWidth, box.clientHeight);
        const at = { x: (area.left + box.clientWidth - area.right) / 2, y: (area.top + box.clientHeight - area.bottom) / 2 };
        const zoom = Math.max(cy.minZoom(), Math.min(cy.maxZoom(), cy.zoom() * request.factor));
        const k = zoom / cy.zoom();
        go({ zoom, pan: { x: at.x - (at.x - cy.pan().x) * k, y: at.y - (at.y - cy.pan().y) * k } }, 260);
      }
    };

    const opening = () => {
      const target = home();
      const zoom = target.zoom * 1.35;
      cy.viewport({ zoom, pan: { x: box.clientWidth / 2, y: box.clientHeight / 2 } });
    };
    if (get().entered) cy.viewport(home());
    else opening();

    // ── Keep hit areas comfortable at every zoom ────────────────────────
    const showHide = () => {
      const state = get();
      cy.batch(() => cy.nodes().forEach((n) => { n.style("display", state.entered && isVisible(state, n.id()) ? "element" : "none"); }));
      scene.wake();
    };
    const resizeTargets = () => {
      const touch = window.matchMedia("(pointer: coarse)").matches;
      cy.batch(() => cy.nodes().forEach((n) => {
        const px = getNode(n.id()).level < 2 ? 56 : touch ? 34 : 28;
        const size = px / cy.zoom();
        n.style({ width: size, height: size });
      }));
    };
    let settle = 0;
    cy.on("zoom", () => { clearTimeout(settle); settle = window.setTimeout(resizeTargets, 90); });
    cy.on("viewport", () => { scene.wake(300); setTip(null); });
    resizeTargets();
    showHide();

    // ── Gestures ────────────────────────────────────────────────────────
    cy.on("tap", "node", (e) => { setTip(null); get().tap(e.target.id()); });
    cy.on("tap", (e) => {
      if (e.target !== cy) return;
      const { x, y } = e.renderedPosition;
      const edge = scene.lineAt(x, y);
      if (edge) return setTip({ x, y, edge });
      setTip(null);
      if (get().panel === "node" || (!get().panel && get().selected)) get().clear();
    });
    cy.on("mouseover", "node", (e) => { scene.hovered = e.target.id(); box.style.cursor = "pointer"; scene.wake(); });
    cy.on("mouseout", "node", () => { scene.hovered = null; box.style.cursor = "grab"; scene.wake(); });
    cy.on("mousemove", (e) => {
      if (e.target !== cy) return setTip(null);
      const { x, y } = e.renderedPosition;
      const edge = scene.lineAt(x, y);
      setTip(edge ? { x, y, edge } : null);
    });
    cy.on("tapstart", () => { cy.stop(); });

    // Dragging a node carries the branch that belongs to it.
    let carried: { id: string; dx: number; dy: number }[] = [];
    cy.on("grab", "node", (e) => {
      const at = e.target.position();
      const id = e.target.id();
      carried = nodes
        .filter((n) => n.id !== id && n.level > 1 && (n.parent === id || (n.parent && getNode(n.parent).parent === id)))
        .map((n) => { const p = cy.getElementById(n.id).position(); return { id: n.id, dx: p.x - at.x, dy: p.y - at.y }; });
    });
    cy.on("drag", "node", (e) => {
      const at = e.target.position();
      cy.batch(() => carried.forEach((c) => cy.getElementById(c.id).position({ x: at.x + c.dx, y: at.y + c.dy })));
      scene.wake(300);
      setTip(null);
    });

    // ── React to the store ──────────────────────────────────────────────
    const unsubscribe = useUniverse.subscribe((state, before) => {
      if (state.revealed !== before.revealed || state.hiddenDomains !== before.hiddenDomains || state.entered !== before.entered) showHide();
      if (state.epoch !== before.epoch) cy.batch(() => homes.forEach((p, id) => cy.getElementById(id).position({ ...p })));
      if (state.entered && !before.entered) go(home(), 1500);
      if (state.camera.id !== before.camera.id) act(state.camera);
      if (state.selected !== before.selected || state.panel !== before.panel || state.path !== before.path || state.story !== before.story) { setTip(null); scene.wake(); }
    });

    const observer = new ResizeObserver(() => {
      cy.resize();
      scene.resize();
      if (!get().entered) opening();
    });
    observer.observe(box);
    const motion = () => { scene.still = reduced.matches; };
    reduced.addEventListener("change", motion);
    scene.start();
    if (process.env.NODE_ENV !== "production") (window as unknown as { __universe?: unknown }).__universe = { cy, store: useUniverse };

    return () => {
      unsubscribe();
      observer.disconnect();
      reduced.removeEventListener("change", motion);
      clearTimeout(settle);
      scene.stop();
      cy.destroy();
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      {/* Cytoscape makes its container position: relative, so the size comes from this wrapper. */}
      <div className="absolute inset-0">
        <div ref={surface} className="h-full w-full cursor-grab touch-none" role="img" aria-label="Interactive map of connected concepts. Use search or the panels to explore it with a keyboard." />
      </div>
      {tip && <Reason tip={tip} />}
    </div>
  );
}

function Reason({ tip }: { tip: Tip }) {
  const { edge, x, y } = tip;
  const left = Math.max(12, Math.min(x - 140, (typeof window === "undefined" ? 1200 : window.innerWidth) - 292));
  return (
    <div className="pointer-events-none absolute z-10 w-70 rounded border border-line bg-surface px-3 py-2.5 text-[13px] leading-snug shadow-xl" style={{ left, top: y > 150 ? y - 16 : y + 18, transform: y > 150 ? "translateY(-100%)" : undefined }}>
      <p className="font-medium text-ink">
        {getNode(edge.from).label} <span className="font-normal text-dim">{verb(edge, true)}</span> {getNode(edge.to).label}
      </p>
      <p className="mt-1 text-soft">{edge.reason}</p>
    </div>
  );
}
