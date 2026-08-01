import type { PointerEvent } from "react";
import type { Complex } from "../../lib/complex";
import { arg, mod } from "../../lib/complex";
import "./ComplexPlane.css";

type ComplexPlaneProps = {
  z: Complex;
  w: Complex;
  product: Complex;
  onChangeZ: (z: Complex) => void;
};

const VIEW = 440;
const PAD = 28;
const HALF = VIEW / 2;
const UNIT = 70;
const RANGE = 2.5;

function toSvg(z: Complex): { x: number; y: number } {
  return {
    x: HALF + z.re * UNIT,
    y: HALF - z.im * UNIT,
  };
}

function fromSvg(x: number, y: number): Complex {
  const re = (x - HALF) / UNIT;
  const im = (HALF - y) / UNIT;
  return {
    re: clamp(re, -RANGE, RANGE),
    im: clamp(im, -RANGE, RANGE),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function ticks(): number[] {
  const values: number[] = [];
  for (let n = -2; n <= 2; n += 1) {
    if (n !== 0) values.push(n);
  }
  return values;
}

export function ComplexPlane({ z, w, product, onChangeZ }: ComplexPlaneProps) {
  const zPt = toSvg(z);
  const wPt = toSvg(w);
  const pPt = toSvg(product);
  const origin = { x: HALF, y: HALF };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    svg.setPointerCapture(event.pointerId);
    moveFromEvent(event, svg);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    moveFromEvent(event, event.currentTarget);
  };

  const moveFromEvent = (
    event: PointerEvent<SVGSVGElement>,
    svg: SVGSVGElement,
  ) => {
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW;
    onChangeZ(fromSvg(x, y));
  };

  return (
    <svg
      className="complex-plane"
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={`Complex plane with z at ${z.re.toFixed(2)} plus ${z.im.toFixed(2)} i`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
    >
      <rect
        x={PAD / 2}
        y={PAD / 2}
        width={VIEW - PAD}
        height={VIEW - PAD}
        className="complex-plane__frame"
      />

      {ticks().map((n) => (
        <g key={`grid-${n}`}>
          <line
            x1={HALF + n * UNIT}
            y1={PAD}
            x2={HALF + n * UNIT}
            y2={VIEW - PAD}
            className="complex-plane__grid"
          />
          <line
            x1={PAD}
            y1={HALF - n * UNIT}
            x2={VIEW - PAD}
            y2={HALF - n * UNIT}
            className="complex-plane__grid"
          />
          <text
            x={HALF + n * UNIT}
            y={HALF + 16}
            className="complex-plane__tick"
            textAnchor="middle"
          >
            {n}
          </text>
          <text
            x={HALF - 12}
            y={HALF - n * UNIT + 4}
            className="complex-plane__tick"
            textAnchor="end"
          >
            {n}i
          </text>
        </g>
      ))}

      <line
        x1={PAD}
        y1={HALF}
        x2={VIEW - PAD}
        y2={HALF}
        className="complex-plane__axis"
      />
      <line
        x1={HALF}
        y1={PAD}
        x2={HALF}
        y2={VIEW - PAD}
        className="complex-plane__axis"
      />
      <text x={VIEW - PAD - 4} y={HALF - 8} className="complex-plane__label">
        Re
      </text>
      <text x={HALF + 8} y={PAD + 14} className="complex-plane__label">
        Im
      </text>

      <circle
        cx={HALF}
        cy={HALF}
        r={mod(z) * UNIT}
        className="complex-plane__modulus"
      />
      <line
        x1={origin.x}
        y1={origin.y}
        x2={HALF + Math.cos(arg(z)) * UNIT}
        y2={HALF - Math.sin(arg(z)) * UNIT}
        className="complex-plane__arg"
      />

      <Arrow from={origin} to={wPt} className="complex-plane__vector complex-plane__vector--w" />
      <Arrow from={origin} to={zPt} className="complex-plane__vector complex-plane__vector--z" />
      <Arrow
        from={origin}
        to={pPt}
        className="complex-plane__vector complex-plane__vector--product"
      />

      <Dot point={wPt} className="complex-plane__dot complex-plane__dot--w" label="w" />
      <Dot point={pPt} className="complex-plane__dot complex-plane__dot--product" label="zw" />
      <Dot point={zPt} className="complex-plane__dot complex-plane__dot--z" label="z" />
    </svg>
  );
}

function Arrow({
  from,
  to,
  className,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  className: string;
}) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const head = 10;
  const left = {
    x: to.x - head * Math.cos(angle - Math.PI / 6),
    y: to.y - head * Math.sin(angle - Math.PI / 6),
  };
  const right = {
    x: to.x - head * Math.cos(angle + Math.PI / 6),
    y: to.y - head * Math.sin(angle + Math.PI / 6),
  };

  return (
    <g className={className}>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
      <polygon points={`${to.x},${to.y} ${left.x},${left.y} ${right.x},${right.y}`} />
    </g>
  );
}

function Dot({
  point,
  className,
  label,
}: {
  point: { x: number; y: number };
  className: string;
  label: string;
}) {
  return (
    <g className={className}>
      <circle cx={point.x} cy={point.y} r={7} />
      <text x={point.x + 10} y={point.y - 10}>
        {label}
      </text>
    </g>
  );
}
