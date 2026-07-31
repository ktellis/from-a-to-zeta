import { useEffect, useRef, useState } from "react";
import {
  zetaCriticalLinePath,
  zetaCriticalLineArcLength,
  zetaZeroMarkers,
} from "./path-data";
import {
  clearCanvas,
  createCartesianPlane,
  drawAmbientField,
  drawCartesianGrid,
  prepareCanvas,
} from "../canvas/cartesianCanvas";
import "./CriticalLineZetaPath.css";

const VIEW = { minX: -3.5, maxX: 7.2, minY: -3.8, maxY: 3.8 };
const WIDTH = 1680;
const HEIGHT = 1100;
const HOLD_MS = 250;
/** Max spacing between trail / dense-path samples (canvas px). */
const SCREEN_SPACING_PX = 1;
const PLANE = createCartesianPlane(VIEW, { width: WIDTH, height: HEIGHT });
const toCanvas = PLANE.project;

/** Defaults locked from the Tune panel. */
const ZETA_VIZ_DEFAULTS = {
  speed: 11,
  trailFadeArc: 120,
  zeroGlowMs: 325,
  zeroGlowRadius: 52,
  tipGlowRadius: 56,
  trailGlow: 1.7,
  trailFalloff: 9.65,
  ambientRadius: 220,
  ambientFalloff: 2.05,
  gridOpacity: 2.05,
  gridFalloff: 0.95,
  gridStep: 0.25,
};

type Knobs = typeof ZETA_VIZ_DEFAULTS;

/** Sweep duration in seconds from speed (∞ when paused). Constant screen px/sec. */
function durationSecFromSpeed(speed: number): number {
  if (speed <= 0) return Number.POSITIVE_INFINITY;
  return 240 / speed;
}

type KnobSpec = {
  key: keyof Knobs;
  label: string;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
  values?: number[];
};

const fixed = (digits: number) => (value: number) => value.toFixed(digits);
const KNOB_SPECS: KnobSpec[] = [
  {
    key: "speed",
    label: "Speed",
    min: 8,
    max: 14,
    step: 0.5,
    format: (value) => `${value} (~${durationSecFromSpeed(value).toFixed(0)}s)`,
  },
  { key: "trailFadeArc", label: "Trail fade", min: 60, max: 180, step: 0.5, format: fixed(1) },
  { key: "trailGlow", label: "Trail glow", min: 0.8, max: 2.6, step: 0.05, format: fixed(2) },
  { key: "trailFalloff", label: "Trail falloff", min: 5, max: 14.3, step: 0.05, format: fixed(2) },
  { key: "ambientRadius", label: "Ambient glow", min: 100, max: 340, step: 10 },
  { key: "ambientFalloff", label: "Ambient falloff", min: 0.5, max: 3.6, step: 0.05, format: fixed(2) },
  { key: "gridOpacity", label: "Grid opacity", min: 0.5, max: 3.6, step: 0.05, format: fixed(2) },
  { key: "gridFalloff", label: "Grid falloff", min: 0.25, max: 1.65, step: 0.05, format: fixed(2) },
  {
    key: "gridStep",
    label: "Grid step",
    min: 0,
    max: 2,
    step: 1,
    values: [0.25, 0.5, 1],
    format: (value) => (value === 0.25 ? "1/4" : value === 0.5 ? "1/2" : "1"),
  },
  { key: "zeroGlowMs", label: "Zero glow (ms)", min: 150, max: 500, step: 25 },
  { key: "zeroGlowRadius", label: "Zero glow size", min: 28, max: 76, step: 2 },
  { key: "tipGlowRadius", label: "Tip glow size", min: 34, max: 78, step: 1 },
];

type Pt = { cx: number; cy: number; x: number; y: number; arc: number };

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
  x: number;
  y: number;
  arc: number;
  screen: number;
};

/** Sample the sparse source path (Catmull–Rom) at a screen-arc position. */
function sampleSourceAtScreen(
  screen: number,
  hintIndex = 1,
): PathSample & { index: number } {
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
    arc: complexArcs[i - 1] + (complexArcs[i] - complexArcs[i - 1]) * u,
    screen: target,
  };
}

type DensePt = {
  cx: number;
  cy: number;
  x: number;
  y: number;
  arc: number;
  screen: number;
};

/**
 * Dense polyline (~1px steps) — playback + trail share this so chords stay invisible.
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
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    arc: a.arc + (b.arc - a.arc) * u,
    screen: target,
  };
}

/**
 * Trail as a slice of the dense screen polyline (~1px steps).
 * Tip stays on the path (no soft-snap tug toward origin).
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

  const tip = sampleAtScreen(headScreen);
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

/** 0 at tail → 1 at tip; `falloff` is the attenuation power (wide range). */
function trailAlpha(t: number, falloff: number): number {
  const x = Math.min(1, Math.max(0, t));
  const p = Math.max(0.12, Math.min(24, falloff));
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
 * Neon trail: short continuous bands with per-band hue + falloff alpha.
 * Restores cyan→violet color and fade without per-segment gradients (FPS killer).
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
  const bloomScale = Math.min(3, glow);
  const widthTaper = (fade: number) =>
    fade ** Math.max(0.35, trailFalloff * 0.65);

  // First index that actually contributes under the current falloff.
  let i0 = 0;
  while (i0 < last && trailAlpha(i0 / last, trailFalloff) < 0.018) {
    i0 += 1;
  }
  if (i0 >= last) return;

  // Enough bands for smooth fade/hue; few enough to keep FPS high.
  const BANDS = 32;
  const span = last - i0;

  for (let b = 0; b < BANDS; b += 1) {
    const from = i0 + Math.floor((span * b) / BANDS);
    const to = Math.min(
      last,
      Math.max(
        from + 1,
        i0 + Math.floor((span * (b + 1)) / BANDS) + (b < BANDS - 1 ? 1 : 0),
      ),
    );
    if (to <= from) continue;

    const t0 = from / last;
    const t1 = to / last;
    const fade =
      (trailAlpha(t0, trailFalloff) + trailAlpha(t1, trailFalloff)) * 0.5;
    if (fade < 0.018) continue;

    const mid = samples[Math.min(last, Math.floor((from + to) / 2))];
    const path = buildTrailPath(samples, from, to);
    ctx.lineCap = b === BANDS - 1 ? "round" : "butt";

    if (glow > 0.001 && fade > 0.03) {
      ctx.strokeStyle = glowFromArc(
        mid.arc,
        Math.min(0.34, 0.2 * bloomScale * fade),
      );
      ctx.lineWidth = Math.max(
        0.8,
        (2.2 + 6.5 * bloomScale) * (0.16 + 0.84 * widthTaper(fade)),
      );
      ctx.stroke(path);
    }

    ctx.strokeStyle = colorFromArc(mid.arc, Math.min(1, fade * 1.12));
    ctx.lineWidth = Math.max(
      0.75,
      (1.15 + fade * 0.75) * (0.25 + 0.75 * widthTaper(fade)),
    );
    ctx.stroke(path);

    if (fade > 0.07) {
      ctx.strokeStyle = hotCoreFromArc(mid.arc, fade * 0.92);
      ctx.lineWidth = Math.max(
        0.7,
        (0.85 + fade * 0.55) * (0.35 + 0.65 * widthTaper(fade)),
      );
      ctx.stroke(path);
    }
  }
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

  clearCanvas(ctx, PLANE, dpr);
  const origin = toCanvas(0, 0);
  const pulse = reduceMotion ? 0 : zeroPulse;
  const head = sampleAtScreen(headScreen);
  const samples = trailSamples(headScreen, trailFadeArc);
  const headPt = toCanvas(head.x, head.y);

  strokeSmoothTrail(ctx, samples, trailGlow, trailFalloff);

  if (pulse > 0.01) {
    drawZeroBurst(
      ctx,
      origin.cx,
      origin.cy,
      Math.max(8, zeroGlowRadius * pulse),
      Math.min(1, pulse * 1.15),
      head.arc,
    );
  } else if (!reduceMotion) {
    drawZeroBurst(
      ctx,
      headPt.cx,
      headPt.cy,
      Math.max(6, tipGlowRadius),
      0.92,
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
  const knobsRef = useRef<Knobs>({ ...ZETA_VIZ_DEFAULTS });
  const glowRef = useRef({ until: 0, lastZeroIndex: -1 });
  const [knobs, setKnobs] = useState<Knobs>({ ...ZETA_VIZ_DEFAULTS });
  const fpsRef = useRef<HTMLElement | null>(null);
  knobsRef.current = knobs;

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
    for (const canvas of [bgCanvas, fgCanvas]) prepareCanvas(canvas, PLANE, dpr);

    // Static layer: grid + ambient (rebuilt when those knobs change).
    const bgCache = {
      radius: -1,
      falloff: -1,
      gridOpacity: -1,
      gridFalloff: -1,
      gridStep: -1,
    };
    const rebuildBackground = () => {
      const knobs = knobsRef.current;
      clearCanvas(bgCtx, PLANE, dpr, "#000");
      drawAmbientField(bgCtx, PLANE, {
        radius: knobs.ambientRadius,
        falloff: knobs.ambientFalloff,
      });
      drawCartesianGrid(bgCtx, PLANE, {
        opacity: knobs.gridOpacity,
        step: knobs.gridStep,
        falloff: knobs.gridFalloff,
      });
      bgCache.radius = knobs.ambientRadius;
      bgCache.falloff = knobs.ambientFalloff;
      bgCache.gridOpacity = knobs.gridOpacity;
      bgCache.gridFalloff = knobs.gridFalloff;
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
        knobs.gridFalloff !== bgCache.gridFalloff ||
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

      const tip = sampleAtScreen(headScreen);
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
    <div className="zeta-path">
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

        {KNOB_SPECS.map((spec) => {
          const value = knobs[spec.key];
          const sliderValue = spec.values ? spec.values.indexOf(value) : value;
          return (
            <label className="zeta-knobs__row" key={spec.key}>
              <span>
                {spec.label}
                <strong>{spec.format?.(value) ?? value}</strong>
              </span>
              <input
                type="range"
                min={spec.min}
                max={spec.max}
                step={spec.step}
                value={sliderValue}
                onChange={(event) => {
                  const raw = Number(event.target.value);
                  const next = spec.values?.[raw] ?? raw;
                  setKnobs((current) => ({ ...current, [spec.key]: next }));
                }}
              />
            </label>
          );
        })}

        <p className="zeta-knobs__hint">
          Tell me the numbers to lock in as defaults.
        </p>
      </aside>
    </div>
  );
}
