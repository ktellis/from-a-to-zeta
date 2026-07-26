import { useMemo, useState, type ReactNode } from "react";
import {
  complex,
  formatComplex,
  formatPolar,
  mod,
  mul,
  type Complex,
} from "../lib/complex";
import { ComplexPlane } from "../visualizations/complex-plane/ComplexPlane";
import "./Playground.css";

const initialZ = complex(1.2, 0.8);
const initialW = complex(0.6, 0.9);

type PlaygroundProps = {
  embedded?: boolean;
};

export function Playground({ embedded = false }: PlaygroundProps) {
  const [z, setZ] = useState<Complex>(initialZ);
  const [w, setW] = useState<Complex>(initialW);

  const product = useMemo(() => mul(z, w), [z, w]);
  const zMod = mod(z);
  const zArgDeg = (Math.atan2(z.im, z.re) * 180) / Math.PI;

  const reset = () => {
    setZ(initialZ);
    setW(initialW);
  };

  const multiplyByI = () => {
    setZ((current) => mul(current, complex(0, 1)));
  };

  return (
    <div className={embedded ? "playground playground--embedded" : "playground"}>
      <header className="playground__header">
        <p className="playground__kicker">01 · Foundations</p>
        <h1>Complex Numbers</h1>
        <p className="playground__lede">
          Drag <span className="swatch swatch--z">z</span> or tune the sliders.
          Watch multiplication by <span className="swatch swatch--w">w</span>{" "}
          rotate and scale into <span className="swatch swatch--p">zw</span>.
        </p>
      </header>

      <div className="playground__stage">
        <ComplexPlane z={z} w={w} product={product} onChangeZ={setZ} />

        <aside className="playground__controls" aria-label="Tunable parameters">
          <ControlGroup label="z real (a)">
            <input
              type="range"
              min={-2.5}
              max={2.5}
              step={0.01}
              value={z.re}
              onChange={(event) =>
                setZ((current) => ({ ...current, re: Number(event.target.value) }))
              }
            />
            <input
              type="number"
              step={0.01}
              value={Number(z.re.toFixed(2))}
              onChange={(event) =>
                setZ((current) => ({
                  ...current,
                  re: Number(event.target.value),
                }))
              }
              aria-label="z real part"
            />
          </ControlGroup>

          <ControlGroup label="z imag (b)">
            <input
              type="range"
              min={-2.5}
              max={2.5}
              step={0.01}
              value={z.im}
              onChange={(event) =>
                setZ((current) => ({ ...current, im: Number(event.target.value) }))
              }
            />
            <input
              type="number"
              step={0.01}
              value={Number(z.im.toFixed(2))}
              onChange={(event) =>
                setZ((current) => ({
                  ...current,
                  im: Number(event.target.value),
                }))
              }
              aria-label="z imaginary part"
            />
          </ControlGroup>

          <ControlGroup label="w real">
            <input
              type="range"
              min={-2.5}
              max={2.5}
              step={0.01}
              value={w.re}
              onChange={(event) =>
                setW((current) => ({ ...current, re: Number(event.target.value) }))
              }
            />
            <input
              type="number"
              step={0.01}
              value={Number(w.re.toFixed(2))}
              onChange={(event) =>
                setW((current) => ({
                  ...current,
                  re: Number(event.target.value),
                }))
              }
              aria-label="w real part"
            />
          </ControlGroup>

          <ControlGroup label="w imag">
            <input
              type="range"
              min={-2.5}
              max={2.5}
              step={0.01}
              value={w.im}
              onChange={(event) =>
                setW((current) => ({ ...current, im: Number(event.target.value) }))
              }
            />
            <input
              type="number"
              step={0.01}
              value={Number(w.im.toFixed(2))}
              onChange={(event) =>
                setW((current) => ({
                  ...current,
                  im: Number(event.target.value),
                }))
              }
              aria-label="w imaginary part"
            />
          </ControlGroup>

          <div className="playground__readout" aria-live="polite">
            <p>
              <strong>z</strong> = {formatComplex(z)}
            </p>
            <p>
              <strong>|z|</strong> = {zMod.toFixed(2)} · <strong>arg</strong> ={" "}
              {zArgDeg.toFixed(1)}°
            </p>
            <p>
              <strong>polar</strong> {formatPolar(z, 2)}
            </p>
            <p>
              <strong>w</strong> = {formatComplex(w)}
            </p>
            <p>
              <strong>zw</strong> = {formatComplex(product)}
            </p>
          </div>

          <div className="playground__actions">
            <button type="button" onClick={multiplyByI}>
              Multiply z by i
            </button>
            <button type="button" className="secondary" onClick={reset}>
              Reset
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ControlGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="control-group">
      <span>{label}</span>
      <div className="control-group__row">{children}</div>
    </label>
  );
}
