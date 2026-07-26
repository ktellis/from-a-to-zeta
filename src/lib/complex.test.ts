import { describe, expect, it } from "vitest";
import { arg, complex, formatComplex, mod, mul } from "./complex";

describe("complex", () => {
  it("multiplies as rotation and scaling", () => {
    const z = complex(1, 1);
    const i = complex(0, 1);
    const product = mul(z, i);
    expect(product.re).toBeCloseTo(-1);
    expect(product.im).toBeCloseTo(1);
  });

  it("computes modulus and argument", () => {
    const z = complex(3, 4);
    expect(mod(z)).toBeCloseTo(5);
    expect(arg(z)).toBeCloseTo(Math.atan2(4, 3));
  });

  it("formats rectangular form", () => {
    expect(formatComplex(complex(1.2, -0.5), 1)).toBe("1.2 − 0.5i");
  });
});
