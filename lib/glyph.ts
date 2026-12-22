import type { Glyph } from "@/data";

const polygon = (sides: number, turn: number) =>
  Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)] as [number, number];
  });

const star = Array.from({ length: 8 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
  const r = i % 2 ? 0.5 : 1.2;
  return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
});

/** Unit outlines, sized so that each shape looks about as heavy as the circle. */
export const GLYPHS: Record<Glyph, [number, number][] | null> = {
  circle: null,
  hexagon: polygon(6, -Math.PI / 2).map(([x, y]) => [x * 1.08, y * 1.08]),
  diamond: polygon(4, 0).map(([x, y]) => [x * 1.2, y * 1.2]),
  square: polygon(4, Math.PI / 4).map(([x, y]) => [x * 1.24, y * 1.24]),
  octagon: polygon(8, Math.PI / 8).map(([x, y]) => [x * 1.05, y * 1.05]),
  triangle: polygon(3, -Math.PI / 2).map(([x, y]) => [x * 1.3, y * 1.3 + 0.16]),
  star,
};

export function traceGlyph(ctx: CanvasRenderingContext2D, glyph: Glyph, x: number, y: number, r: number) {
  const points = GLYPHS[glyph];
  ctx.beginPath();
  if (!points) {
    ctx.arc(x, y, r, 0, Math.PI * 2);
    return;
  }
  points.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * r, y + py * r) : ctx.moveTo(x + px * r, y + py * r)));
  ctx.closePath();
}
