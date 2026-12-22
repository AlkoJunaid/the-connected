import { ImageResponse } from "next/og";
import { edges, findPath, getNode, nodes, pairKey } from "@/lib/graph";
import { computeLayout } from "@/lib/layout";

export const alt = "A dark map of connected concepts, titled The Connected";
export const size = { width: 1200, height: 627 };
export const contentType = "image/png";

/** The link preview is drawn from the real graph, so it stays true as the graph grows. */
export default function Image() {
  const home = computeLayout(false);
  const at = (id: string) => ({ x: 800 + home.get(id)!.x * 0.34, y: 313 + home.get(id)!.y * 0.4 });
  const steps = findPath("artificial-intelligence", "customer-retention") ?? [];
  const lit = new Set(steps.map((s) => pairKey(s.from, s.to)));
  const stops = new Set(steps.flatMap((s) => [s.from, s.to]));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#080D18", color: "#F8FAFC" }}>
      <svg width="1200" height="627" viewBox="0 0 1200 627" style={{ position: "absolute", left: 0, top: 0 }}>
        {[...edges].sort((a, b) => Number(lit.has(pairKey(a.from, a.to))) - Number(lit.has(pairKey(b.from, b.to)))).map((e) => {
          const a = at(e.from), b = at(e.to), on = lit.has(pairKey(e.from, e.to));
          return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={getNode(e.to).color} strokeWidth={on ? 4 : 1} strokeOpacity={on ? 1 : 0.16} />;
        })}
        {nodes.map((n) => <circle key={n.id} cx={at(n.id).x} cy={at(n.id).y} r={n.level < 2 ? 11 : stops.has(n.id) ? 8 : 4} fill={n.color} />)}
        <defs><linearGradient id="fade"><stop offset="0.3" stopColor="#080D18" /><stop offset="0.56" stopColor="#080D18" stopOpacity="0" /></linearGradient></defs>
        <rect width="1200" height="627" fill="url(#fade)" />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 64, width: 560 }}>
        <div style={{ fontSize: 78, letterSpacing: -3, lineHeight: 1 }}>THE</div>
        <div style={{ fontSize: 78, letterSpacing: -3, lineHeight: 1 }}>CONNECTED</div>
        <div style={{ fontSize: 28, lineHeight: 1.35, marginTop: 26, color: "#B6C3D8" }}>Everything is connected. The interesting part is discovering how.</div>
      </div>
    </div>,
    size,
  );
}
