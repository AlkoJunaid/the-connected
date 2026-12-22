import type { Core } from "cytoscape";
import { conceptsIn, degree, edges, getNode, neighbours, nodes, pairKey, triangles } from "./graph";
import type { GraphEdge, GraphNode } from "./graph";
import { traceGlyph } from "./glyph";
import type { Point } from "./layout";
import { focusOf, isVisible, useUniverse } from "./store";

interface Body {
  node: GraphNode;
  /** 0 hidden, 1 fully present */
  presence: number;
  /** brightness, eased towards its target so that focus changes feel soft */
  light: number;
  origin: string;
  x: number;
  y: number;
  r: number;
}

interface Line { edge: GraphEdge; key: string; a: Body; b: Body; light: number; focal: number; bend: number; phase: number; contains: boolean }

const BG = "#080D18";
const INK = "#F8FAFC";
const TAU = Math.PI * 2;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",");
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

/** A small seeded generator, so the sky is the same for everybody. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/**
 * Draws the universe. Cytoscape owns positions, gestures and the viewport. This
 * class reads them each frame and paints everything the visitor sees, which keeps
 * labels sharp at any zoom and lets light travel along the connections.
 */
export class Scene {
  hovered: string | null = null;
  still: boolean;
  private ctx: CanvasRenderingContext2D;
  private bodies = new Map<string, Body>();
  private order: Body[];
  private lines: Line[];
  private glow = new Map<string, HTMLCanvasElement>();
  private rgb = new Map<string, string>();
  private sky: HTMLCanvasElement | null = null;
  private stars: { x: number; y: number; d: number; s: number; a: number }[];
  private frame = 0;
  private last = 0;
  private tick = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private intro = 1;
  private busyUntil = 0;
  private fieldLight = new Map<number, number>();
  private labelWidths = new Map<string, number>();
  private font = "sans-serif";

  constructor(private canvas: HTMLCanvasElement, private cy: Core, private homes: Map<string, Point>, reducedMotion: boolean) {
    this.ctx = canvas.getContext("2d")!;
    this.still = reducedMotion;
    this.font = getComputedStyle(document.body).fontFamily || this.font;
    document.fonts?.ready.then(() => this.labelWidths.clear());
    for (const node of nodes) {
      const deg = degree(node.id);
      const r = node.level === 0 ? 17 : node.level === 1 ? 14 : node.level === 2 ? 4.4 + Math.min(deg, 20) * 0.27 : 3.6 + deg * 0.2;
      this.bodies.set(node.id, { node, presence: 0, light: 0, origin: node.parent ?? "core", x: 0, y: 0, r });
      if (!this.rgb.has(node.color)) this.rgb.set(node.color, rgb(node.color));
    }
    this.order = [...this.bodies.values()].sort((a, b) => b.node.level - a.node.level);
    const random = seeded(77);
    this.lines = edges.map((edge) => ({
      edge, key: pairKey(edge.from, edge.to), a: this.bodies.get(edge.from)!, b: this.bodies.get(edge.to)!,
      light: 0, focal: 0, bend: edge.kind === "contains" ? 0 : (random() > 0.5 ? 1 : -1) * (0.08 + random() * 0.08), phase: random(),
      contains: edge.kind === "contains",
    }));
    this.stars = Array.from({ length: 240 }, () => ({ x: random(), y: random(), d: 0.012 + random() * 0.05, s: random() > 0.92 ? 1.6 : 1, a: 0.12 + random() * 0.38 }));
    this.resize();
  }

  start() {
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      this.tick++;
      // When nothing is moving, half the frames are enough and save battery.
      if (now > this.busyUntil && this.tick % 2) return;
      const dt = Math.min(64, now - (this.last || now));
      this.last = now;
      this.draw(now, dt);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() { cancelAnimationFrame(this.frame); }
  wake(ms = 1200) { this.busyUntil = Math.max(this.busyUntil, performance.now() + ms); }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.sky = this.paintSky();
    this.wake();
  }

  /** Finds a lit connection under the pointer, so its reason can be shown. */
  lineAt(x: number, y: number): GraphEdge | null {
    let best: GraphEdge | null = null;
    let nearest = 9;
    for (const line of this.lines) {
      if (line.focal < 0.5) continue;
      const c = this.control(line);
      for (let t = 0.12; t <= 0.88; t += 0.04) {
        const p = quad(line.a, c, line.b, t);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < nearest) { nearest = d; best = line.edge; }
      }
    }
    return best;
  }

  private paintSky() {
    const sky = document.createElement("canvas");
    sky.width = Math.max(1, Math.round(this.w / 2));
    sky.height = Math.max(1, Math.round(this.h / 2));
    const c = sky.getContext("2d")!;
    c.fillStyle = BG;
    c.fillRect(0, 0, sky.width, sky.height);
    const wash = (x: number, y: number, r: number, color: string) => {
      const g = c.createRadialGradient(x * sky.width, y * sky.height, 0, x * sky.width, y * sky.height, r * Math.max(sky.width, sky.height));
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(8,13,24,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, sky.width, sky.height);
    };
    wash(0.72, 0.16, 0.62, "rgba(59,130,246,.10)");
    wash(0.16, 0.86, 0.6, "rgba(139,92,246,.085)");
    wash(0.52, 0.55, 0.42, "rgba(20,184,166,.05)");
    return sky;
  }

  private sprite(color: string) {
    let s = this.glow.get(color);
    if (!s) {
      s = document.createElement("canvas");
      s.width = s.height = 128;
      const c = s.getContext("2d")!;
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      const base = this.rgb.get(color)!;
      g.addColorStop(0, `rgba(${base},1)`);
      g.addColorStop(0.25, `rgba(${base},.42)`);
      g.addColorStop(0.6, `rgba(${base},.1)`);
      g.addColorStop(1, `rgba(${base},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      this.glow.set(color, s);
    }
    return s;
  }

  private halo(color: string, x: number, y: number, r: number, alpha: number) {
    if (alpha < 0.01 || x + r < 0 || y + r < 0 || x - r > this.w || y - r > this.h) return;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(this.sprite(color), x - r, y - r, r * 2, r * 2);
  }

  private control(line: Line): Point {
    const dx = line.b.x - line.a.x;
    const dy = line.b.y - line.a.y;
    return { x: (line.a.x + line.b.x) / 2 - dy * line.bend * 2, y: (line.a.y + line.b.y) / 2 + dx * line.bend * 2 };
  }

  private draw(now: number, dt: number) {
    const { ctx, cy } = this;
    const state = useUniverse.getState();
    const zoom = cy.zoom();
    const pan = cy.pan();
    const time = this.still ? 0 : now / 1000;
    const step = (rate: number) => (this.still ? 1 : 1 - Math.exp(-dt / rate));
    const focus = focusOf(state, this.hovered);
    const chosen = focus?.mode === "route" ? null : state.selected;
    const size = clamp(zoom ** 0.5, 0.62, 1.5);

    this.intro += ((state.entered ? 0 : 1) - this.intro) * step(420);
    const intro = this.intro;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.sky!, 0, 0, this.w, this.h);

    ctx.fillStyle = INK;
    for (const s of this.stars) {
      const x = (((s.x * this.w + pan.x * s.d) % this.w) + this.w) % this.w;
      const y = (((s.y * this.h + pan.y * s.d) % this.h) + this.h) % this.h;
      ctx.globalAlpha = s.a;
      ctx.fillRect(x, y, s.s, s.s);
    }

    // ── Work out where everything is ────────────────────────────────────
    let moving = false;
    for (const body of this.bodies.values()) {
      const id = body.node.id;
      const shown = state.entered && isVisible(state, id);
      if (shown && body.presence < 0.02) body.origin = state.openedBy.get(id) ?? body.node.parent ?? "core";
      const target = shown ? 1 : 0;
      if (Math.abs(target - body.presence) > 0.004) {
        body.presence += (target - body.presence) * step(shown ? 190 : 130);
        moving = true;
      } else body.presence = target;

      const lit = !focus ? 1 : focus.nodes.has(id) ? 1.25 : focus.near.has(id) ? 0.42 : body.node.level < 2 ? 0.4 : 0.16;
      if (Math.abs(lit - body.light) > 0.01) { body.light += (lit - body.light) * step(130); moving = true; }
    }
    for (const body of this.bodies.values()) {
      const home = cy.getElementById(body.node.id).position();
      let x = home.x, y = home.y;
      if (body.presence < 1 && body.node.level > 0) {
        const from = cy.getElementById(body.origin).position();
        const t = ease(body.presence);
        x = from.x + (x - from.x) * t;
        y = from.y + (y - from.y) * t;
      }
      body.x = x * zoom + pan.x;
      body.y = y * zoom + pan.y;
    }
    if (moving || intro > 0.02 && intro < 0.98) this.wake(200);

    this.drawOrbits(zoom, pan, intro);

    ctx.globalCompositeOperation = "lighter";
    for (const body of this.order) {
      if (body.node.level !== 1) continue;
      const home = cy.getElementById(body.node.id).position();
      this.halo(body.node.color, home.x * zoom + pan.x, home.y * zoom + pan.y, 400 * zoom, 0.085 * Math.max(body.presence, intro * 0.9) * (focus ? 0.6 : 1));
    }
    this.drawUndiscovered(zoom, pan, intro, time, state.hiddenDomains);
    this.drawFields(state.explored, focus !== null, step(260), time);
    ctx.globalCompositeOperation = "source-over";

    this.drawLines(focus, state.explored, step(140), time, size);
    this.drawNodes(state.explored, chosen, time, size);
    if (state.entered) this.drawLabels(chosen, state.explored, focus !== null, zoom, size);
    ctx.globalAlpha = 1;
  }

  private drawOrbits(zoom: number, pan: Point, intro: number) {
    const { ctx } = this;
    const ring = this.homes.get("data")!;
    const sideways = Math.max(...["product", "customer", "growth", "design"].map((d) => Math.abs(this.homes.get(d)!.x))) / Math.sin((TAU / 7) * 2);
    ctx.strokeStyle = "rgba(148,190,230,1)";
    ctx.lineWidth = 1;
    for (const [k, alpha] of [[0.5, 0.05], [1, 0.1], [1.52, 0.05]] as const) {
      ctx.globalAlpha = alpha * (1 - intro * 0.5);
      ctx.beginPath();
      ctx.ellipse(pan.x, pan.y, sideways * k * zoom, Math.abs(ring.y) * k * zoom, 0, 0, TAU);
      ctx.stroke();
    }
  }

  /** Concepts nobody has opened yet stay in the distance as faint points. */
  private drawUndiscovered(zoom: number, pan: Point, intro: number, time: number, hidden: ReadonlySet<string>) {
    const { ctx, cy } = this;
    if (intro > 0.01) {
      ctx.lineWidth = 1;
      for (const line of this.lines) {
        const p = cy.getElementById(line.a.node.id).position();
        const q = cy.getElementById(line.b.node.id).position();
        const ax = p.x * zoom + pan.x, ay = p.y * zoom + pan.y, bx = q.x * zoom + pan.x, by = q.y * zoom + pan.y;
        ctx.strokeStyle = line.a.node.color;
        ctx.globalAlpha = intro * (0.13 + 0.07 * Math.sin(time * 0.7 + line.phase * TAU));
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) / 2 - (by - ay) * line.bend * 2, (ay + by) / 2 + (bx - ax) * line.bend * 2, bx, by);
        ctx.stroke();
      }
    }
    for (const body of this.order) {
      if (body.node.level < 2 && intro < 0.01) continue;
      if (body.node.domain && hidden.has(body.node.domain)) continue;
      const strength = (1 - body.presence) * (0.34 + intro * 0.5);
      if (strength < 0.02) continue;
      const home = cy.getElementById(body.node.id).position();
      const x = home.x * zoom + pan.x, y = home.y * zoom + pan.y;
      if (x < -10 || y < -10 || x > this.w + 10 || y > this.h + 10) continue;
      const r = body.node.level < 2 ? 3.4 : 1.5;
      if (intro > 0.05) this.halo(body.node.color, x, y, r * 6, strength * 0.4);
      ctx.globalAlpha = strength * (0.8 + 0.2 * Math.sin(time * 1.3 + body.r * 40));
      ctx.fillStyle = body.node.color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  }

  /** Three explored concepts that all connect close a field, as links do in Ingress. */
  private drawFields(explored: ReadonlySet<string>, focused: boolean, k: number, time: number) {
    const { ctx } = this;
    triangles.forEach((t, i) => {
      const on = t.every((id) => explored.has(id) && this.bodies.get(id)!.presence > 0.9);
      const light = this.fieldLight.get(i) ?? 0;
      if (!on && light < 0.005) { if (light) this.fieldLight.delete(i); return; }
      // Starts bright, then settles.
      const next = on ? (light === 0 ? 3.4 : light + (1 - light) * k * 0.22) : light + (0 - light) * k;
      this.fieldLight.set(i, next);
      const [a, b, c] = t.map((id) => this.bodies.get(id)!);
      const g = ctx.createLinearGradient(a.x, a.y, (b.x + c.x) / 2 + 0.1, (b.y + c.y) / 2);
      g.addColorStop(0, a.node.color);
      g.addColorStop(1, b.node.color);
      ctx.globalAlpha = Math.min(0.34, next * (focused ? 0.05 : 0.085) * (0.92 + 0.08 * Math.sin(time * 0.8 + i)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fill();
    });
  }

  private drawLines(focus: ReturnType<typeof focusOf>, explored: ReadonlySet<string>, k: number, time: number, size: number) {
    const { ctx } = this;
    const pulses: { x: number; y: number; r: number; a: number; color: string }[] = [];
    for (const line of this.lines) {
      const presence = Math.min(line.a.presence, line.b.presence);
      const { from, to } = line.edge;
      const focal = focus?.pairs.has(line.key) ? 1 : 0;
      const indirect = !focal && focus?.mode === "node" && !line.contains && (focus.nodes.has(from) || focus.nodes.has(to)) && (focus.nodes.has(from) ? focus.nodes.has(to) || focus.near.has(to) : focus.near.has(from));
      const known = explored.has(from) && explored.has(to);
      const target = focal ? 0.85 : focus ? (indirect ? 0.13 : 0.03) : known ? 0.42 : line.contains ? 0.2 : 0.12;
      line.light += (target - line.light) * k;
      line.focal += (focal - line.focal) * k;
      if (presence < 0.03 || line.light < 0.012) continue;
      const { a, b } = line;
      if (Math.max(a.x, b.x) < -40 || Math.max(a.y, b.y) < -40 || Math.min(a.x, b.x) > this.w + 40 || Math.min(a.y, b.y) > this.h + 40) continue;

      const c = this.control(line);
      ctx.globalAlpha = line.light * presence;
      if (line.focal > 0.3 && a.node.color !== b.node.color) {
        const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        g.addColorStop(0, a.node.color);
        g.addColorStop(1, b.node.color);
        ctx.strokeStyle = g;
      } else ctx.strokeStyle = a.node.level === 0 ? b.node.color : a.node.color;
      ctx.lineWidth = 1 + line.focal * (focus?.mode === "route" ? 1.6 : 0.6);
      ctx.setLineDash(indirect ? [2, 5] : []);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (line.focal > 0.5 && !line.contains && length > 50) {
        if (line.edge.kind !== "relates") this.arrow(line, c, b.r * size + 7, presence);
        if (!this.still) {
          const count = focus?.mode === "route" ? 2 : 1;
          for (let n = 0; n < count; n++) {
            const t = (time * clamp(110 / length, 0.1, 0.6) + line.phase + n / count) % 1;
            const p = quad(a, c, b, t);
            pulses.push({ ...p, r: 9, a: Math.sin(t * Math.PI) * 0.95 * line.focal, color: t < 0.5 ? a.node.color : b.node.color });
          }
        }
      } else if (!focus && !this.still && !line.contains && presence > 0.9) {
        // At rest, only a few connections carry light at any one time.
        const t = (time * 0.09 + line.phase * 9) % 9;
        if (t < 1) pulses.push({ ...quad(a, c, b, t), r: 7, a: Math.sin(t * Math.PI) * 0.6, color: a.node.color });
      }
    }
    ctx.globalCompositeOperation = "lighter";
    for (const p of pulses) {
      this.halo(p.color, p.x, p.y, p.r, p.a);
      ctx.fillStyle = INK;
      ctx.globalAlpha = p.a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.3, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  private arrow(line: Line, c: Point, gap: number, presence: number) {
    const { ctx } = this;
    const { a, b } = line;
    let t = 1;
    let p = quad(a, c, b, t);
    while (t > 0.5 && Math.hypot(p.x - b.x, p.y - b.y) < gap) { t -= 0.012; p = quad(a, c, b, t); }
    const q = quad(a, c, b, t - 0.03);
    const angle = Math.atan2(p.y - q.y, p.x - q.x);
    ctx.globalAlpha = 0.95 * line.focal * presence;
    ctx.fillStyle = b.node.color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - Math.cos(angle - 0.42) * 8, p.y - Math.sin(angle - 0.42) * 8);
    ctx.lineTo(p.x - Math.cos(angle + 0.42) * 8, p.y - Math.sin(angle + 0.42) * 8);
    ctx.closePath();
    ctx.fill();
  }

  private drawNodes(explored: ReadonlySet<string>, selected: string | null, time: number, size: number) {
    const { ctx } = this;
    for (const body of this.order) {
      if (body.presence < 0.02) continue;
      const { node, x, y } = body;
      if (x < -60 || y < -60 || x > this.w + 60 || y > this.h + 60) continue;
      const chosen = node.id === selected;
      const hover = node.id === this.hovered;
      const r = body.r * size * (0.4 + 0.6 * ease(body.presence)) * (chosen ? 1.25 : hover ? 1.15 : 1);
      const alpha = Math.min(1, body.light) * body.presence;
      const known = node.level < 2 || explored.has(node.id);

      ctx.globalCompositeOperation = "lighter";
      this.halo(node.color, x, y, r * (chosen ? 5 : node.level < 2 ? 3.6 : 3.4), alpha * (chosen ? 0.6 : known ? 0.4 : 0.2));
      ctx.globalCompositeOperation = "source-over";

      ctx.globalAlpha = Math.min(1, body.presence * 1.4);
      ctx.fillStyle = BG;
      traceGlyph(ctx, node.glyph, x, y, r);
      ctx.fill();

      ctx.globalAlpha = alpha;
      if (node.level === 0) this.drawCore(x, y, r, time);
      else if (node.level === 1) this.drawDomain(body, r, explored, time);
      else {
        // Hollow until explored, solid afterwards.
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = node.color;
        ctx.globalAlpha = alpha * (known ? 1 : 0.2);
        ctx.fill();
      }
      if (chosen && node.level > 0) this.drawConnectionRing(node.id, x, y, r + 11, time, body.presence);
    }
  }

  private drawCore(x: number, y: number, r: number, time: number) {
    const { ctx } = this;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 2;
    nodes.filter((n) => n.level === 1).forEach((d, i) => {
      const a = -Math.PI / 2 + (i / 7) * TAU + time * 0.05;
      ctx.strokeStyle = d.color;
      ctx.beginPath();
      ctx.arc(x, y, r, a + 0.07, a + TAU / 7 - 0.07);
      ctx.stroke();
    });
  }

  private drawDomain(body: Body, r: number, explored: ReadonlySet<string>, time: number) {
    const { ctx } = this;
    const { node, x, y } = body;
    ctx.strokeStyle = node.color;
    ctx.lineWidth = 1.75;
    ctx.stroke();
    ctx.fillStyle = node.color;
    traceGlyph(ctx, node.glyph, x, y, r * 0.45);
    ctx.fill();
    // One mark for each concept in the domain. Explored ones are bright.
    const list = conceptsIn(node.id);
    const base = ctx.globalAlpha;
    const turn = time * 0.03;
    list.forEach((id, i) => {
      const a = turn + (i / list.length) * TAU;
      const lit = explored.has(id);
      ctx.globalAlpha = base * (lit ? 1 : 0.38);
      ctx.lineWidth = lit ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r * 1.62), y + Math.sin(a) * (r * 1.62));
      ctx.lineTo(x + Math.cos(a) * (r * (lit ? 1.95 : 1.8)), y + Math.sin(a) * (r * (lit ? 1.95 : 1.8)));
      ctx.stroke();
    });
    ctx.globalAlpha = base;
  }

  /** One segment for each connection, in the colour of the domain it leads to. */
  private drawConnectionRing(id: string, x: number, y: number, r: number, time: number, presence: number) {
    const { ctx } = this;
    const list = neighbours(id).map((n) => getNode(n.id).color).sort();
    const gap = Math.min(0.09, (TAU / list.length) * 0.25);
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = presence;
    list.forEach((color, i) => {
      const a = time * 0.12 + (i / list.length) * TAU;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, a + gap, a + TAU / list.length - gap);
      ctx.stroke();
    });
  }

  private drawLabels(selected: string | null, explored: ReadonlySet<string>, focused: boolean, zoom: number, size: number) {
    const { ctx } = this;
    // Labels keep clear of the interface: the left column, or the top bar on phones.
    const taken: [number, number, number, number][] = [this.w >= 1024 ? [0, 0, 240, this.h] : [0, 0, this.w, 62]];
    const candidates = this.order
      .filter((b) => b.presence > 0.35 && b.x > -80 && b.x < this.w + 80 && b.y > -20 && b.y < this.h + 20)
      .map((b) => {
        const { node } = b;
        let rank = degree(node.id) + (explored.has(node.id) ? 8 : 0);
        if (node.level < 2) rank += 200;
        if (focused && b.light > 0.8) rank += 300;
        if (node.id === this.hovered) rank += 1000;
        if (node.id === selected) rank += 2000;
        return { b, rank };
      })
      .sort((p, q) => q.rank - p.rank);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    for (const { b, rank } of candidates) {
      const { node } = b;
      const important = rank >= 100;
      if (!important && (focused ? b.light < 0.3 : false)) continue;
      if (!important && zoom < 0.42) continue;
      const domain = node.level === 1;
      const px = domain ? 13 : node.level === 0 ? 14 : node.id === selected ? 14 : 12;
      const text = node.level < 2 ? node.label.toUpperCase() : node.label;
      ctx.font = `${node.level < 2 || node.id === selected ? 600 : 500} ${px}px ${this.font}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = node.level < 2 ? "1.5px" : "0px";
      const key = `${px}${text}`;
      let width = this.labelWidths.get(key);
      if (!width) { width = ctx.measureText(text).width; this.labelWidths.set(key, width); }
      const lift = b.r * size * (domain ? 1.95 : 1) + (node.id === selected ? 20 : 7);
      const side = width / 2 + b.r * size + 9;
      const onScreen = b.x > 0 && b.x < this.w;
      const inside = (x: number) => (onScreen ? clamp(x, width / 2 + 8, Math.max(width / 2 + 8, this.w - width / 2 - 8)) : x);
      // Below is the usual place. Lit labels may move to another side to stay visible.
      const places: Point[] = [{ x: inside(b.x), y: b.y + lift }];
      if (focused && b.light > 0.8 && node.level > 1) places.push({ x: inside(b.x), y: b.y - lift - px - 2 }, { x: b.x + side, y: b.y - px / 2 }, { x: b.x - side, y: b.y - px / 2 });
      const spot = places.find((p) => node.id === selected || !taken.some((t) => p.x - width / 2 - 4 < t[2] && p.x + width / 2 + 4 > t[0] && p.y - 1 < t[3] && p.y + px + 3 > t[1]));
      if (!spot) continue;
      taken.push([spot.x - width / 2 - 4, spot.y - 1, spot.x + width / 2 + 4, spot.y + px + 3]);
      ctx.globalAlpha = clamp(b.light, 0, 1) * clamp((b.presence - 0.35) * 2, 0, 1) * (important || focused ? 1 : 0.82);
      ctx.strokeStyle = "rgba(8,13,24,.85)";
      ctx.lineWidth = 4;
      ctx.strokeText(text, spot.x, spot.y);
      ctx.fillStyle = domain ? node.color : INK;
      ctx.fillText(text, spot.x, spot.y);
    }
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  }
}

function quad(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

