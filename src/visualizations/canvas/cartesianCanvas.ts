export type CartesianView = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type CanvasSize = { width: number; height: number };
export type CanvasPoint = { cx: number; cy: number };

export type CartesianPlane = CanvasSize & {
  view: CartesianView;
  project: (x: number, y: number) => CanvasPoint;
};

export function createCartesianPlane(
  view: CartesianView,
  { width, height }: CanvasSize,
): CartesianPlane {
  return {
    view,
    width,
    height,
    project: (x, y) => ({
      cx: ((x - view.minX) / (view.maxX - view.minX)) * width,
      cy: height - ((y - view.minY) / (view.maxY - view.minY)) * height,
    }),
  };
}

export function prepareCanvas(
  canvas: HTMLCanvasElement,
  plane: CanvasSize,
  dpr: number,
) {
  canvas.width = Math.floor(plane.width * dpr);
  canvas.height = Math.floor(plane.height * dpr);
}

export function clearCanvas(
  ctx: CanvasRenderingContext2D,
  plane: CanvasSize,
  dpr: number,
  color?: string,
) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, plane.width, plane.height);
  } else {
    ctx.clearRect(0, 0, plane.width, plane.height);
  }
}

type AmbientOptions = {
  radius: number;
  falloff: number;
  strength?: number;
};

export function drawAmbientField(
  ctx: CanvasRenderingContext2D,
  plane: CartesianPlane,
  { radius, falloff, strength = 0.14 }: AmbientOptions,
) {
  const origin = plane.project(0, 0);
  const fieldR = Math.max(40, radius);
  const power = Math.max(0.25, Math.min(8, falloff));
  const field = ctx.createRadialGradient(
    origin.cx,
    origin.cy,
    0,
    origin.cx,
    origin.cy,
    fieldR,
  );

  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    const edge = t ** power;
    const alpha = strength * (1 - edge) ** 2;
    const r = Math.round(34 + edge * 105);
    const g = Math.round(211 - edge * 119);
    const b = Math.round(238 + edge * 8);
    field.addColorStop(t, `rgba(${r},${g},${b},${alpha.toFixed(4)})`);
  }
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, plane.width, plane.height);

  const coreR = fieldR * 0.28;
  const bloom = ctx.createRadialGradient(
    origin.cx,
    origin.cy,
    0,
    origin.cx,
    origin.cy,
    coreR,
  );
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    const edge = t ** Math.max(0.5, power * 0.85);
    bloom.addColorStop(
      t,
      `rgba(186,230,253,${(strength * (1 - edge) ** 2.2).toFixed(4)})`,
    );
  }
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, plane.width, plane.height);
}

type GridOptions = {
  step: number;
  opacity: number;
  falloff: number;
};

export function drawCartesianGrid(
  ctx: CanvasRenderingContext2D,
  plane: CartesianPlane,
  { step: requestedStep, opacity, falloff }: GridOptions,
) {
  const { view, width, height, project } = plane;
  const origin = project(0, 0);
  const strength = Math.max(0, opacity);
  const step = requestedStep <= 0.25 ? 0.25 : requestedStep <= 0.5 ? 0.5 : 1;
  const majorEvery = Math.round(1 / step);
  const power = Math.max(0.25, Math.min(8, falloff));

  const fadeAt = (cx: number, cy: number) => {
    const xRange = cx < origin.cx ? origin.cx : width - origin.cx;
    const yRange = cy < origin.cy ? origin.cy : height - origin.cy;
    const nx = Math.abs(cx - origin.cx) / Math.max(1, xRange);
    const ny = Math.abs(cy - origin.cy) / Math.max(1, yRange);
    return (1 - Math.min(1, Math.hypot(nx, ny)) ** power) ** 2;
  };

  const gradient = (
    vertical: boolean,
    fixed: number,
    alpha: number,
    rgb: string,
  ) => {
    const paint = vertical
      ? ctx.createLinearGradient(0, 0, 0, height)
      : ctx.createLinearGradient(0, 0, width, 0);
    for (let i = 0; i <= 32; i += 1) {
      const p = i / 32;
      const cx = vertical ? fixed : p * width;
      const cy = vertical ? p * height : fixed;
      paint.addColorStop(
        p,
        `rgba(${rgb},${Math.min(0.85, alpha * fadeAt(cx, cy)).toFixed(4)})`,
      );
    }
    return paint;
  };

  const line = (
    vertical: boolean,
    coordinate: number,
    alpha: number,
    lineWidth: number,
    rgb = "125,211,252",
  ) => {
    const { cx, cy } = vertical
      ? project(coordinate, 0)
      : project(0, coordinate);
    const fixed = vertical ? cx : cy;
    ctx.strokeStyle = gradient(vertical, fixed, alpha, rgb);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
    } else {
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
    }
    ctx.stroke();
  };

  const drawRange = (vertical: boolean, min: number, max: number) => {
    const first = Math.ceil(min / step - 1e-9);
    const last = Math.floor(max / step + 1e-9);
    for (let i = first; i <= last; i += 1) {
      if (i === 0) continue;
      const major = i % majorEvery === 0;
      line(
        vertical,
        i * step,
        (major ? 0.16 : 0.07) * strength,
        major ? 1.1 : 0.9,
      );
    }
  };

  drawRange(true, view.minX, view.maxX);
  drawRange(false, view.minY, view.maxY);
  const axisAlpha = Math.min(0.75, 0.28 * Math.max(0.35, strength));
  line(false, 0, axisAlpha, 1.35, "186,230,253");
  line(true, 0, axisAlpha, 1.35, "186,230,253");
}
