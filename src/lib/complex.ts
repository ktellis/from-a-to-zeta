export type Complex = {
  re: number;
  im: number;
};

export function complex(re: number, im = 0): Complex {
  return { re, im };
}

export function add(z: Complex, w: Complex): Complex {
  return { re: z.re + w.re, im: z.im + w.im };
}

export function mul(z: Complex, w: Complex): Complex {
  return {
    re: z.re * w.re - z.im * w.im,
    im: z.re * w.im + z.im * w.re,
  };
}

export function mod(z: Complex): number {
  return Math.hypot(z.re, z.im);
}

export function arg(z: Complex): number {
  return Math.atan2(z.im, z.re);
}

export function formatComplex(z: Complex, digits = 2): string {
  const re = z.re.toFixed(digits);
  const im = Math.abs(z.im).toFixed(digits);
  const sign = z.im < 0 ? "−" : "+";
  return `${re} ${sign} ${im}i`;
}

export function formatPolar(z: Complex, digits = 2): string {
  const r = mod(z).toFixed(digits);
  const theta = ((arg(z) * 180) / Math.PI).toFixed(digits);
  return `${r} (cos ${theta}° + i sin ${theta}°)`;
}
