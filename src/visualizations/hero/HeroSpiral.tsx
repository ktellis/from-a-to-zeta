import "./HeroSpiral.css";

function spiralPath(
  turns: number,
  a: number,
  b: number,
  phase = 0,
  samples = 360,
): string {
  const points: string[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = (i / samples) * turns * Math.PI * 2 + phase;
    const r = a + b * t;
    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(3)} ${y.toFixed(3)}`);
  }
  return points.join(" ");
}

const axes = [-4, -3, -2, -1, 1, 2, 3, 4];
const imag = [-3, -2, -1, 1, 2, 3];

export function HeroSpiral() {
  return (
    <svg
      className="hero-spiral"
      viewBox="-5.2 -3.6 10.4 7.2"
      role="img"
      aria-label="Decorative complex-plane spirals"
    >
      <defs>
        <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="35%" stopColor="rgba(122, 196, 255, 0.12)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <linearGradient id="spiral-a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="spiral-b" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id="spiral-c" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
      </defs>

      {axes.map((n) => (
        <line
          key={`vx-${n}`}
          x1={n}
          y1={-3.3}
          x2={n}
          y2={3.3}
          className="hero-spiral__grid"
        />
      ))}
      {imag.map((n) => (
        <line
          key={`hy-${n}`}
          x1={-4.8}
          y1={n}
          x2={4.8}
          y2={n}
          className="hero-spiral__grid"
        />
      ))}

      <line x1="-4.9" y1="0" x2="4.9" y2="0" className="hero-spiral__axis" />
      <line x1="0" y1="-3.4" x2="0" y2="3.4" className="hero-spiral__axis" />

      {axes.map((n) => (
        <text
          key={`xlabel-${n}`}
          x={n}
          y={0.38}
          className="hero-spiral__tick"
          textAnchor="middle"
        >
          {n}
        </text>
      ))}
      {imag.map((n) => (
        <text
          key={`ylabel-${n}`}
          x={-0.18}
          y={-n + 0.08}
          className="hero-spiral__tick"
          textAnchor="end"
        >
          {n > 0 ? `${n}i` : n === -1 ? "−i" : `−${Math.abs(n)}i`}
        </text>
      ))}

      <circle cx="0" cy="0" r="2.8" fill="url(#hero-glow)" />

      <path
        d={spiralPath(3.2, 0.08, 0.18, 0.2)}
        className="hero-spiral__curve"
        stroke="url(#spiral-a)"
      />
      <path
        d={spiralPath(2.8, 0.12, 0.22, 1.1)}
        className="hero-spiral__curve"
        stroke="url(#spiral-b)"
      />
      <path
        d={spiralPath(3.0, 0.05, 0.2, 2.2)}
        className="hero-spiral__curve"
        stroke="url(#spiral-c)"
      />
      <path
        d={spiralPath(2.4, 0.2, 0.16, 3.4)}
        className="hero-spiral__curve hero-spiral__curve--soft"
        stroke="url(#spiral-a)"
      />
    </svg>
  );
}
