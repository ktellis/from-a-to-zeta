import { useEffect, useRef, useState } from "react";
import {
  zetaCriticalLinePath,
  zetaCriticalLineArcLength,
  zetaZeroMarkers,
} from "./path-data";
import "./CriticalLineZetaPath.css";

const VIEW = { minX: -3.5, maxX: 7.2, minY: -3.8, maxY: 3.8 };
const WIDTH = 1680;
const HEIGHT = 1100;
const HOLD_MS = 250;
/** Max spacing between trail / dense-path samples (canvas px). */
const SCREEN_SPACING_PX = 1.5;

/** Defaults — locked from Tune panel. */
export const ZETA_VIZ_DEFAULTS = {
  /**
   * Playback speed 0–14 (0 = paused, higher = faster).
   * Full sweep duration ≈ 240/speed seconds at constant on-screen (pixel) speed.
   */
  speed: 7,
  /** Visible trail length (complex-arc units → converted to canvas px). */
  trailFadeArc: 63,
  /** How long a zero-hit glow takes to fade out (ms). */
  zeroGlowMs: 325,
  /** Peak zero-glow radius in canvas pixels. */
  zeroGlowRadius: 52,
  /** Trail tip star radius in canvas pixels. */
  tipGlowRadius: 56,
  /** Soft trail under-glow strength. */
  trailGlow: 1.4,
  /**
   * Trail falloff attenuation (power).
   * Lower ≈ gentler/longer visible tail; higher ≈ sharper drop toward the tip.
   */
  trailFalloff: 14.85,
  /** Ambient origin wash radius in canvas pixels. */
  ambientRadius: 390,
  /** Ambient wash falloff power (higher = tighter to origin). */
  ambientFalloff: 2,
  /** Grid line visibility multiplier (1 ≈ previous look). */
  gridOpacity: 1.25,
  /** Grid spacing in complex-plane units: 1, 0.5 (½), or 0.25 (¼). */
  gridStep: 0.5,
};

type Knobs = typeof ZETA_VIZ_DEFAULTS;

/** Sweep duration in seconds from speed (∞ when paused). Constant screen px/sec. */
function durationSecFromSpeed(speed: number): number {
  if (speed <= 0) return Number.POSITIVE_INFINITY;
  return 240 / speed;
}

type Pt = { cx: number; cy: number; x: number; y: number; arc: number };

function toCanvas(x: number, y: number): { cx: number; cy: number } {
  const cx = ((x - VIEW.minX) / (VIEW.maxX - VIEW.minX)) * WIDTH;
  const cy = HEIGHT - ((y - VIEW.minY) / (VIEW.maxY - VIEW.minY)) * HEIGHT;
  return { cx, cy };
}

/** Mean canvas px per complex-plane unit (for trail-fade knob ↔ screen length). */
const PX_PER_COMPLEX =
  0.5 *
  (WIDTH / (VIEW.maxX - VIEW.minX) + HEIGHT / (VIEW.maxY - VIEW.minY));

/**
 * Cumulative path length in canvas pixels (screen-space).
 * Playback uses this so the tip travels equal on-screen distance per second.
 */
const zetaScreenArcLength: Float64Array = (() => {
  const path = zetaCriticalLinePath;
  const out = new Float64Array(path.length);
  let prev = toCanvas(path[0].x, path[0].y);
  out[0] = 0;
  for (let i = 1; i < path.length; i += 1) {
    const cur = toCanvas(path[i].x, path[i].y);
    out[i] =
      out[i - 1] + Math.hypot(cur.cx - prev.cx, cur.cy - prev.cy);
    prev = cur;
  }
  return out;
})();

const SCREEN_PATH_LENGTH = zetaScreenArcLength[zetaScreenArcLength.length - 1];

/**
 * Neon cycle locked to cyan → blue → violet (reference aesthetic).
 * Same complex arc always maps to the same hue — does not follow the tip.
 */
function colorFromArc(arc: number, alpha = 1): string {
  const cycle = ((arc * 9.5) % 220 + 220) % 220;
  const h = cycle <= 110 ? 186 + cycle * 0.9 : 285 - (cycle - 110) * 0.9;
  return `hsla(${h.toFixed(1)} 95% 68% / ${alpha})`;
}

function glowFromArc(arc: number, alpha = 1): string {
  const cycle = ((arc * 9.5) % 220 + 220) % 220;
  const h = cycle <= 110 ? 186 + cycle * 0.9 : 285 - (cycle - 110) * 0.9;
  return `hsla(${h.toFixed(1)} 100% 72% / ${alpha})`;
}

function hotCoreFromArc(arc: number, alpha = 1): string {
  const cycle = ((arc * 9.5) % 220 + 220) % 220;
  const h = cycle <= 110 ? 186 + cycle * 0.9 : 285 - (cycle - 110) * 0.9;
  return `hsla(${h.toFixed(1)} 40% 94% / ${alpha})`;
}

/** Binary search on the sparse source screen-arc table. */
function indexAtSourceScreen(target: number): number {
  const arcs = zetaScreenArcLength;
  let lo = 0;
  let hi = arcs.length - 1;
  const t = Math.max(0, Math.min(arcs[hi], target));
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arcs[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function catmullRom(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  u: number,
): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
}

type PathSample = {
  index: number;
  x: number;
  y: number;
  t: number;
  arc: number;
  screen: number;
};

/** Sample the sparse source path (Catmull–Rom) at a screen-arc position. */
function sampleSourceAtScreen(screen: number, hintIndex = 1): PathSample {
  const screens = zetaScreenArcLength;
  const complexArcs = zetaCriticalLineArcLength;
  const path = zetaCriticalLinePath;
  const target = Math.max(0, Math.min(SCREEN_PATH_LENGTH, screen));

  let i = Math.max(1, Math.min(hintIndex, screens.length - 1));
  if (Math.abs(screens[i] - target) > 40) {
    i = Math.max(1, indexAtSourceScreen(target));
  } else if (screens[i] < target) {
    while (i < screens.length - 1 && screens[i] < target) i += 1;
  } else {
    while (i > 1 && screens[i - 1] > target) i -= 1;
  }

  const s0 = screens[i - 1];
  const s1 = screens[i];
  const span = Math.max(1e-9, s1 - s0);
  const u = (target - s0) / span;
  const i0 = Math.max(0, i - 2);
  const i3 = Math.min(path.length - 1, i + 1);
  const p0 = path[i0];
  const p1 = path[i - 1];
  const p2 = path[i];
  const p3 = path[i3];
  return {
    index: i,
    x: catmullRom(p0.x, p1.x, p2.x, p3.x, u),
    y: catmullRom(p0.y, p1.y, p2.y, p3.y, u),
    t: p1.t + (p2.t - p1.t) * u,
    arc: complexArcs[i - 1] + (complexArcs[i] - complexArcs[i - 1]) * u,
    screen: target,
  };
}

type DensePt = {
  cx: number;
  cy: number;
  x: number;
  y: number;
  t: number;
  arc: number;
  screen: number;
};

/**
 * Dense polyline (~1.5px steps) — playback + trail share this so chords stay invisible.
 */
const densePath: DensePt[] = (() => {
  const out: DensePt[] = [];
  let hint = 1;
  const n = Math.max(2, Math.ceil(SCREEN_PATH_LENGTH / SCREEN_SPACING_PX));
  for (let i = 0; i <= n; i += 1) {
    const screen =
      i === n ? SCREEN_PATH_LENGTH : (SCREEN_PATH_LENGTH * i) / n;
    const s = sampleSourceAtScreen(screen, hint);
    hint = s.index;
    const { cx, cy } = toCanvas(s.x, s.y);
    out.push({
      cx,
      cy,
      x: s.x,
      y: s.y,
      t: s.t,
      arc: s.arc,
      screen,
    });
  }
  return out;
})();

const denseScreenArc = Float64Array.from(densePath.map((p) => p.screen));

function indexAtDense(target: number): number {
  const arcs = denseScreenArc;
  let lo = 0;
  let hi = arcs.length - 1;
  const t = Math.max(0, Math.min(arcs[hi], target));
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arcs[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Continuous sample on the dense screen path (linear between neighbors). */
function sampleAtScreen(screen: number, hintIndex = 1): PathSample {
  const arcs = denseScreenArc;
  const target = Math.max(0, Math.min(SCREEN_PATH_LENGTH, screen));
  let i = Math.max(1, Math.min(hintIndex, arcs.length - 1));
  if (Math.abs(arcs[i] - target) > 8) {
    i = Math.max(1, indexAtDense(target));
  } else if (arcs[i] < target) {
    while (i < arcs.length - 1 && arcs[i] < target) i += 1;
  } else {
    while (i > 1 && arcs[i - 1] > target) i -= 1;
  }
  const a = densePath[i - 1];
  const b = densePath[i];
  const span = Math.max(1e-9, b.screen - a.screen);
  const u = (target - a.screen) / span;
  return {
    index: i,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    t: a.t + (b.t - a.t) * u,
    arc: a.arc + (b.arc - a.arc) * u,
    screen: target,
  };
}

function paintBase(ctx: CanvasRenderingContext2D, dpr: number) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Soft ambient wash at origin — live-tunable radius, smooth falloff to black. */
function paintAmbientField(
  ctx: CanvasRenderingContext2D,
  ambientRadius: number,
  ambientFalloff: number,
) {
  const origin = toCanvas(0, 0);
  const fieldR = Math.max(40, ambientRadius);
  const falloff = Math.max(0.25, Math.min(8, ambientFalloff));

  const field = ctx.createRadialGradient(
    origin.cx,
    origin.cy,
    0,
    origin.cx,
    origin.cy,
    fieldR,
  );
  const fieldStops = 28;
  for (let i = 0; i <= fieldStops; i += 1) {
    const t = i / fieldStops;
    const edge = t ** falloff;
    const alpha = 0.14 * (1 - edge) * (1 - edge);
    const r = Math.round(34 + edge * (139 - 34));
    const g = Math.round(211 - edge * (211 - 92));
    const b = Math.round(238 - edge * (238 - 246));
    field.addColorStop(t, `rgba(${r}, ${g}, ${b}, ${Math.max(0, alpha).toFixed(4)})`);
  }
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const coreR = fieldR * 0.28;
  const bloom = ctx.createRadialGradient(
    origin.cx,
    origin.cy,
    0,
    origin.cx,
    origin.cy,
    coreR,
  );
  const bloomStops = 20;
  for (let i = 0; i <= bloomStops; i += 1) {
    const t = i / bloomStops;
    const edge = t ** Math.max(0.5, falloff * 0.85);
    const alpha = 0.14 * (1 - edge) ** 2.2;
    bloom.addColorStop(
      t,
      `rgba(186, 230, 253, ${Math.max(0, alpha).toFixed(4)})`,
    );
  }
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/**
 * Grid + axes drawn AFTER ambient so lines stay visible over the wash.
 * `gridOpacity` 1 ≈ clear; 2 ≈ strong.
 */
function paintGrid(
  ctx: CanvasRenderingContext2D,
  gridOpacity: number,
  gridStep: number,
) {
  const origin = toCanvas(0, 0);
  const strength = Math.max(0, gridOpacity);
  const step = gridStep <= 0.25 ? 0.25 : gridStep <= 0.5 ? 0.5 : 1;
  const majorEvery = Math.round(1 / step);

  const drawV = (x: number, alpha: number, width: number) => {
    if (alpha < 0.004) return;
    const { cx } = toCanvas(x, 0);
    ctx.strokeStyle = `rgba(125, 211, 252, ${Math.min(0.85, alpha).toFixed(4)})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, HEIGHT);
    ctx.stroke();
  };
  const drawH = (y: number, alpha: number, width: number) => {
    if (alpha < 0.004) return;
    const { cy } = toCanvas(0, y);
    ctx.strokeStyle = `rgba(125, 211, 252, ${Math.min(0.85, alpha).toFixed(4)})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(WIDTH, cy);
    ctx.stroke();
  };

  // Stronger base alphas so the knob actually reads on top of ambient.
  const iMinX = Math.ceil(VIEW.minX / step - 1e-9);
  const iMaxX = Math.floor(VIEW.maxX / step + 1e-9);
  for (let i = iMinX; i <= iMaxX; i += 1) {
    if (i === 0) continue;
    const major = i % majorEvery === 0;
    const alpha = (major ? 0.16 : 0.07) * strength;
    drawV(i * step, alpha, major ? 1.1 : 0.9);
  }

  const iMinY = Math.ceil(VIEW.minY / step - 1e-9);
  const iMaxY = Math.floor(VIEW.maxY / step + 1e-9);
  for (let i = iMinY; i <= iMaxY; i += 1) {
    if (i === 0) continue;
    const major = i % majorEvery === 0;
    const alpha = (major ? 0.16 : 0.07) * strength;
    drawH(i * step, alpha, major ? 1.1 : 0.9);
  }

  const axisA = Math.min(0.75, 0.28 * Math.max(0.35, strength));
  ctx.strokeStyle = `rgba(186, 230, 253, ${axisA.toFixed(4)})`;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(0, origin.cy);
  ctx.lineTo(WIDTH, origin.cy);
  ctx.moveTo(origin.cx, 0);
  ctx.lineTo(origin.cx, HEIGHT);
  ctx.stroke();
}

/**
 * Trail as a slice of the dense screen polyline (~1.5px steps — no visible chords).
 * Tip is soft-snapped separately; body stays on the dense path (no mid-trail yank).
 */
function trailSamples(headScreen: number, fadeComplexArc: number): Pt[] {
  const fadeScreen = fadeComplexArc * PX_PER_COMPLEX;
  const startScreen = Math.max(0, headScreen - fadeScreen);
  const i0 = indexAtDense(startScreen);
  const i1 = Math.max(i0 + 1, indexAtDense(headScreen));

  const pts: Pt[] = [];
  for (let i = i0; i <= i1; i += 1) {
    const raw = densePath[i];
    pts.push({
      cx: raw.cx,
      cy: raw.cy,
      x: raw.x,
      y: raw.y,
      arc: raw.arc,
    });
  }

  const tip = tipAtScreen(headScreen);
  const tipPt = toCanvas(tip.x, tip.y);
  if (pts.length === 0) {
    pts.push({
      cx: tipPt.cx,
      cy: tipPt.cy,
      x: tip.x,
      y: tip.y,
      arc: tip.arc,
    });
  } else {
    const last = pts[pts.length - 1];
    last.cx = tipPt.cx;
    last.cy = tipPt.cy;
    last.x = tip.x;
    last.y = tip.y;
    last.arc = tip.arc;
  }
  return pts;
}

/** Pull a sample onto the origin when its complex arc is near a known zero. */
function softSnapToZero(s: PathSample): PathSample {
  const arcs = zetaCriticalLineArcLength;
  const window = 0.05;
  let bestDist = window;
  let found = false;
  for (const z of zetaZeroMarkers) {
    const d = Math.abs(arcs[z.index] - s.arc);
    if (d < bestDist) {
      bestDist = d;
      found = true;
    }
  }
  if (!found) return s;
  const u = 1 - bestDist / window;
  const ease = u * u * (3 - 2 * u);
  return {
    ...s,
    x: s.x * (1 - ease),
    y: s.y * (1 - ease),
  };
}

/** Tip sample at a screen-arc position, snapped near zeros. */
function tipAtScreen(headScreen: number): PathSample {
  return softSnapToZero(sampleAtScreen(headScreen));
}

/** 0 at tail → 1 at tip; `falloff` is the attenuation power (wide range). */
function trailAlpha(t: number, falloff: number): number {
  const x = Math.min(1, Math.max(0, t));
  const p = Math.max(0.12, Math.min(22, falloff));
  return x ** p;
}

/** Single continuous polyline Path2D. */
function buildTrailPath(samples: Pt[], from: number, to: number): Path2D {
  const path = new Path2D();
  if (to <= from) return path;
  path.moveTo(samples[from].cx, samples[from].cy);
  for (let i = from + 1; i <= to; i += 1) {
    path.lineTo(samples[i].cx, samples[i].cy);
  }
  return path;
}

/**
 * Neon trail: continuous Path2D bands (not thousands of 1px strokes).
 * Dense samples keep the curve smooth; few draw calls keep frame pacing even.
 */
function strokeSmoothTrail(
  ctx: CanvasRenderingContext2D,
  samples: Pt[],
  trailGlow: number,
  trailFalloff: number,
) {
  if (samples.length < 2) return;

  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  const last = samples.length - 1;
  const glow = Math.max(0, trailGlow);
  const widthTaper = (fade: number) =>
    fade ** Math.max(0.35, trailFalloff * 0.65);
  const BANDS = 40;

  const strokeBands = (
    minFade: number,
    widthAt: (fade: number) => number,
    colorAt: (arc: number, fade: number) => string,
  ) => {
    for (let b = 0; b < BANDS; b += 1) {
      const t0 = b / BANDS;
      const t1 = (b + 1) / BANDS;
      const fade =
        (trailAlpha(t0, trailFalloff) + trailAlpha(t1, trailFalloff)) * 0.5;
      if (fade < minFade) continue;

      const i0 = Math.floor(last * t0);
      const i1 = Math.max(i0 + 1, Math.floor(last * t1));
      // One-sample overlap so butt joints don’t hairline.
      const iEnd = Math.min(last, i1 + (b < BANDS - 1 ? 1 : 0));
      const mid = samples[Math.min(last, Math.floor((i0 + iEnd) / 2))];

      ctx.lineCap = b === BANDS - 1 ? "round" : "butt";
      ctx.strokeStyle = colorAt(mid.arc, fade);
      ctx.lineWidth = Math.max(0.75, widthAt(fade));
      ctx.stroke(buildTrailPath(samples, i0, iEnd));
    }
  };

  if (glow > 0.001) {
    const bloomScale = Math.min(3, glow);
    // Single under-glow pass for cohesion (stable AA).
    const bloomFade = trailAlpha(0.8, trailFalloff);
    if (bloomFade > 0.02) {
      let iBloom = 0;
      while (
        iBloom < last &&
        trailAlpha(iBloom / last, trailFalloff) < 0.03
      ) {
        iBloom += 1;
      }
      ctx.lineCap = "round";
      ctx.strokeStyle = glowFromArc(
        samples[Math.min(last, Math.floor(last * 0.8))].arc,
        Math.min(0.22, 0.14 * bloomScale * bloomFade),
      );
      ctx.lineWidth =
        (2.8 + 8 * bloomScale) * (0.2 + 0.8 * widthTaper(bloomFade));
      ctx.stroke(buildTrailPath(samples, iBloom, last));
    }
    strokeBands(
      0.03,
      (fade) =>
        (1.6 + 5 * bloomScale) * (0.15 + 0.85 * widthTaper(fade)),
      (arc, fade) =>
        glowFromArc(arc, Math.min(0.28, 0.14 * bloomScale * fade)),
    );
  }

  strokeBands(
    0.02,
    (fade) => (0.85 + fade * 0.5) * (0.22 + 0.78 * widthTaper(fade)),
    (arc, fade) => colorFromArc(arc, Math.min(1, fade * 1.05)),
  );

  strokeBands(
    0.06,
    (fade) => (0.35 + fade * 0.28) * (0.3 + 0.7 * widthTaper(fade)),
    (arc, fade) => hotCoreFromArc(arc, fade * 0.88),
  );
}

/** Starburst zero hit — smooth bloom (no banding) + thin cross rays. */
function drawZeroBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  intensity: number,
  arc: number,
) {
  if (intensity < 0.02 || radius < 1) return;
  const a = Math.min(1, intensity);

  const cycle = ((arc * 9.5) % 220 + 220) % 220;
  const h = cycle <= 110 ? 186 + cycle * 0.9 : 285 - (cycle - 110) * 0.9;
  // Convert rough HSL hue to RGB for smooth rgba stops (avoids hsla banding).
  const hue = ((h % 360) + 360) % 360;
  const toRgb = (sat: number, light: number) => {
    const s = sat / 100;
    const l = light / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) [r, g, b] = [c, x, 0];
    else if (hue < 120) [r, g, b] = [x, c, 0];
    else if (hue < 180) [r, g, b] = [0, c, x];
    else if (hue < 240) [r, g, b] = [0, x, c];
    else if (hue < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
    };
  };
  const cBright = toRgb(90, 72);
  const cMid = toRgb(95, 58);

  const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  const stops = 18;
  for (let i = 0; i <= stops; i += 1) {
    const t = i / stops;
    const edge = t * t * (3 - 2 * t);
    const alpha = a * (0.7 * (1 - edge) ** 2.2);
    if (t < 0.08) {
      const w = 1 - t / 0.08;
      bloom.addColorStop(
        t,
        `rgba(255,255,255,${(0.55 * a * w + alpha * (1 - w)).toFixed(4)})`,
      );
    } else {
      const mix = Math.min(1, (t - 0.08) / 0.5);
      const r = Math.round(cBright.r + (cMid.r - cBright.r) * mix);
      const g = Math.round(cBright.g + (cMid.g - cBright.g) * mix);
      const b = Math.round(cBright.b + (cMid.b - cBright.b) * mix);
      bloom.addColorStop(t, `rgba(${r},${g},${b},${alpha.toFixed(4)})`);
    }
  }
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  const drawRay = (angle: number, length: number, width: number, alpha: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-length, 0, length, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.42, `rgba(255,255,255,${alpha * 0.45})`);
    g.addColorStop(0.5, `rgba(255,255,255,${Math.min(1, alpha)})`);
    g.addColorStop(0.58, `rgba(255,255,255,${alpha * 0.45})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-length, -width / 2, length * 2, width);
    ctx.restore();
  };

  const long = radius * 1.45;
  const short = radius * 0.9;
  drawRay(0, long, Math.max(0.65, radius * 0.04), 0.8 * a);
  drawRay(Math.PI / 2, long, Math.max(0.6, radius * 0.035), 0.7 * a);
  drawRay(Math.PI / 4, short, Math.max(0.45, radius * 0.025), 0.35 * a);
  drawRay(-Math.PI / 4, short, Math.max(0.45, radius * 0.025), 0.35 * a);

  ctx.beginPath();
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.arc(cx, cy, Math.max(1.3, radius * 0.05), 0, Math.PI * 2);
  ctx.fill();
}

type DrawOpts = {
  headScreen: number;
  dpr: number;
  reduceMotion: boolean;
  zeroPulse: number;
  trailFadeArc: number;
  zeroGlowRadius: number;
  tipGlowRadius: number;
  trailGlow: number;
  trailFalloff: number;
};

function drawDynamic(ctx: CanvasRenderingContext2D, opts: DrawOpts) {
  const {
    headScreen,
    dpr,
    reduceMotion,
    zeroPulse,
    trailFadeArc,
    zeroGlowRadius,
    tipGlowRadius,
    trailGlow,
    trailFalloff,
  } = opts;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // Ambient lives on the cached bg canvas — keep fg light for smooth FPS.

  // Axes are on the bg canvas — never parallax fg alone or zeros drift off origin.
  const origin = toCanvas(0, 0);
  const pulse = reduceMotion ? 0 : zeroPulse;
  const head = tipAtScreen(headScreen);
  const samples = trailSamples(headScreen, trailFadeArc);
  const headPt = toCanvas(head.x, head.y);
  if (samples.length > 0) {
    const last = samples[samples.length - 1];
    last.cx = headPt.cx;
    last.cy = headPt.cy;
    last.x = head.x;
    last.y = head.y;
    last.arc = head.arc;
  }

  strokeSmoothTrail(ctx, samples, trailGlow, trailFalloff);

  const atOrigin = Math.hypot(head.x, head.y) < 0.04;

  // Zero glow always exactly at graph origin.
  if (pulse > 0.01) {
    drawZeroBurst(
      ctx,
      origin.cx,
      origin.cy,
      Math.max(8, zeroGlowRadius * pulse),
      Math.min(1, pulse * 1.15),
      head.arc,
    );
  }

  // Tip star — same burst style as zero glow; size is tunable.
  if (!reduceMotion && !atOrigin) {
    drawZeroBurst(
      ctx,
      headPt.cx,
      headPt.cy,
      Math.max(6, tipGlowRadius),
      0.92,
      head.arc,
    );
  } else if (!reduceMotion && atOrigin && pulse < 0.05) {
    // Still show a tip star on the origin when not in a zero pulse.
    drawZeroBurst(
      ctx,
      origin.cx,
      origin.cy,
      Math.max(6, tipGlowRadius * 0.85),
      0.85,
      head.arc,
    );
  }

  ctx.beginPath();
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.arc(headPt.cx, headPt.cy, Math.max(1.1, tipGlowRadius * 0.045), 0, Math.PI * 2);
  ctx.fill();
}

export function CriticalLineZetaPath() {
  const bgRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const knobsRef = useRef<Knobs>({ ...ZETA_VIZ_DEFAULTS });
  const glowRef = useRef({ until: 0, lastZeroIndex: -1 });

  const [speed, setSpeed] = useState(ZETA_VIZ_DEFAULTS.speed);
  const [trailFadeArc, setTrailFadeArc] = useState(
    ZETA_VIZ_DEFAULTS.trailFadeArc,
  );
  const [zeroGlowMs, setZeroGlowMs] = useState(ZETA_VIZ_DEFAULTS.zeroGlowMs);
  const [zeroGlowRadius, setZeroGlowRadius] = useState(
    ZETA_VIZ_DEFAULTS.zeroGlowRadius,
  );
  const [tipGlowRadius, setTipGlowRadius] = useState(
    ZETA_VIZ_DEFAULTS.tipGlowRadius,
  );
  const [trailGlow, setTrailGlow] = useState(ZETA_VIZ_DEFAULTS.trailGlow);
  const [trailFalloff, setTrailFalloff] = useState(
    ZETA_VIZ_DEFAULTS.trailFalloff,
  );
  const [ambientRadius, setAmbientRadius] = useState(
    ZETA_VIZ_DEFAULTS.ambientRadius,
  );
  const [ambientFalloff, setAmbientFalloff] = useState(
    ZETA_VIZ_DEFAULTS.ambientFalloff,
  );
  const [gridOpacity, setGridOpacity] = useState(ZETA_VIZ_DEFAULTS.gridOpacity);
  const [gridStep, setGridStep] = useState(ZETA_VIZ_DEFAULTS.gridStep);
  const fpsRef = useRef<HTMLElement | null>(null);

  knobsRef.current = {
    speed,
    trailFadeArc,
    zeroGlowMs,
    zeroGlowRadius,
    tipGlowRadius,
    trailGlow,
    trailFalloff,
    ambientRadius,
    ambientFalloff,
    gridOpacity,
    gridStep,
  };

  const reduceMotion = useRef(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  ).current;

  useEffect(() => {
    const bgCanvas = bgRef.current;
    const fgCanvas = fgRef.current;
    if (!bgCanvas || !fgCanvas) return;
    const bgCtx = bgCanvas.getContext("2d");
    const fgCtx = fgCanvas.getContext("2d", { alpha: true });
    if (!bgCtx || !fgCtx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [bgCanvas, fgCanvas]) {
      c.width = Math.floor(WIDTH * dpr);
      c.height = Math.floor(HEIGHT * dpr);
    }

    // Static layer: grid + ambient (rebuilt when those knobs change).
    const bgCache = {
      radius: -1,
      falloff: -1,
      gridOpacity: -1,
      gridStep: -1,
    };
    const rebuildBackground = () => {
      const knobs = knobsRef.current;
      paintBase(bgCtx, dpr);
      paintAmbientField(bgCtx, knobs.ambientRadius, knobs.ambientFalloff);
      // Grid on top of ambient — otherwise the wash hides it.
      paintGrid(bgCtx, knobs.gridOpacity, knobs.gridStep);
      bgCache.radius = knobs.ambientRadius;
      bgCache.falloff = knobs.ambientFalloff;
      bgCache.gridOpacity = knobs.gridOpacity;
      bgCache.gridStep = knobs.gridStep;
    };
    rebuildBackground();

    const maxScreen = SCREEN_PATH_LENGTH;
    let raf = 0;
    let lastNow = performance.now();
    let headScreen = reduceMotion ? maxScreen : 0;
    let holdUntil = 0;
    const fpsMeter = { frames: 0, window: lastNow };

    const tick = (now: number) => {
      // Frame-rate independent step: distance = speed * dt
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      fpsMeter.frames += 1;
      const fpsElapsed = now - fpsMeter.window;
      if (fpsElapsed >= 500) {
        if (fpsRef.current) {
          fpsRef.current.textContent = String(
            Math.round((fpsMeter.frames * 1000) / fpsElapsed),
          );
        }
        fpsMeter.frames = 0;
        fpsMeter.window = now;
      }

      const knobs = knobsRef.current;
      if (
        knobs.ambientRadius !== bgCache.radius ||
        knobs.ambientFalloff !== bgCache.falloff ||
        knobs.gridOpacity !== bgCache.gridOpacity ||
        knobs.gridStep !== bgCache.gridStep
      ) {
        rebuildBackground();
      }
      const durSec = durationSecFromSpeed(knobs.speed);

      if (!reduceMotion) {
        if (holdUntil > 0) {
          if (now >= holdUntil) {
            holdUntil = 0;
            headScreen = 0;
            glowRef.current.lastZeroIndex = -1;
          }
        } else if (headScreen >= maxScreen) {
          headScreen = maxScreen;
          holdUntil = now + HOLD_MS;
        } else if (Number.isFinite(durSec)) {
          // Constant on-screen speed — no mid-step zero freeze (that hitch felt like chop).
          const speedPx = maxScreen / durSec;
          headScreen = Math.min(maxScreen, headScreen + speedPx * dt);
        }
      }

      const tip = tipAtScreen(headScreen);
      for (const z of zetaZeroMarkers) {
        const zArc = zetaCriticalLineArcLength[z.index];
        if (
          tip.arc + 0.02 >= zArc &&
          glowRef.current.lastZeroIndex < z.index
        ) {
          glowRef.current.lastZeroIndex = z.index;
          glowRef.current.until = now + knobs.zeroGlowMs;
        }
      }
      if (Math.hypot(tip.x, tip.y) < 0.1) {
        glowRef.current.until = Math.max(
          glowRef.current.until,
          now + knobs.zeroGlowMs * 0.65,
        );
      }

      const remaining = glowRef.current.until - now;
      const zeroPulse =
        remaining > 0
          ? Math.min(1, remaining / Math.max(knobs.zeroGlowMs, 1))
          : 0;

      drawDynamic(fgCtx, {
        headScreen,
        dpr,
        reduceMotion,
        zeroPulse,
        trailFadeArc: knobs.trailFadeArc,
        zeroGlowRadius: knobs.zeroGlowRadius,
        tipGlowRadius: knobs.tipGlowRadius,
        trailGlow: knobs.trailGlow,
        trailFalloff: knobs.trailFalloff,
      });

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [reduceMotion]);

  return (
    <div className="zeta-path" ref={wrapRef}>
      <div className="zeta-path__stack">
        <canvas
          ref={bgRef}
          className="zeta-path__canvas zeta-path__canvas--bg"
          width={WIDTH}
          height={HEIGHT}
          aria-hidden
        />
        <canvas
          ref={fgRef}
          className="zeta-path__canvas zeta-path__canvas--fg"
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label="Animated path of the Riemann zeta function along the critical line"
        />
      </div>

      <aside className="zeta-knobs" aria-label="Visualization tuners">
        <p className="zeta-knobs__title">Tune</p>
        <p className="zeta-knobs__fps">
          FPS <strong ref={fpsRef}>—</strong>
        </p>

        <label className="zeta-knobs__row">
          <span>
            Speed
            <strong>
              {speed <= 0
                ? "paused"
                : `${speed} (~${durationSecFromSpeed(speed).toFixed(0)}s)`}
            </strong>
          </span>
          <input
            type="range"
            min={0}
            max={14}
            step={0.5}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Trail fade
            <strong>{trailFadeArc.toFixed(1)}</strong>
          </span>
          <input
            type="range"
            min={36}
            max={90}
            step={0.5}
            value={trailFadeArc}
            onChange={(e) => setTrailFadeArc(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Trail glow
            <strong>{trailGlow.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={0.8}
            max={2}
            step={0.05}
            value={trailGlow}
            onChange={(e) => setTrailGlow(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Trail falloff
            <strong>{trailFalloff.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={9.7}
            max={20}
            step={0.05}
            value={trailFalloff}
            onChange={(e) => setTrailFalloff(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Ambient glow
            <strong>{ambientRadius}</strong>
          </span>
          <input
            type="range"
            min={100}
            max={680}
            step={10}
            value={ambientRadius}
            onChange={(e) => setAmbientRadius(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Ambient falloff
            <strong>{ambientFalloff.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={0.4}
            max={3.6}
            step={0.05}
            value={ambientFalloff}
            onChange={(e) => setAmbientFalloff(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Grid opacity
            <strong>{gridOpacity.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={gridOpacity}
            onChange={(e) => setGridOpacity(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Grid step
            <strong>
              {gridStep <= 0.25 ? "1/4" : gridStep <= 0.5 ? "1/2" : "1"}
            </strong>
          </span>
          <input
            type="range"
            min={0}
            max={2}
            step={1}
            value={gridStep <= 0.25 ? 0 : gridStep <= 0.5 ? 1 : 2}
            onChange={(e) =>
              setGridStep(([0.25, 0.5, 1] as const)[Number(e.target.value)])
            }
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Zero glow (ms)
            <strong>{zeroGlowMs}</strong>
          </span>
          <input
            type="range"
            min={100}
            max={550}
            step={25}
            value={zeroGlowMs}
            onChange={(e) => setZeroGlowMs(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Zero glow size
            <strong>{zeroGlowRadius}</strong>
          </span>
          <input
            type="range"
            min={28}
            max={76}
            step={2}
            value={zeroGlowRadius}
            onChange={(e) => setZeroGlowRadius(Number(e.target.value))}
          />
        </label>

        <label className="zeta-knobs__row">
          <span>
            Tip glow size
            <strong>{tipGlowRadius}</strong>
          </span>
          <input
            type="range"
            min={34}
            max={78}
            step={1}
            value={tipGlowRadius}
            onChange={(e) => setTipGlowRadius(Number(e.target.value))}
          />
        </label>

        <p className="zeta-knobs__hint">
          Tell me the numbers to lock in as defaults.
        </p>
      </aside>
    </div>
  );
}
