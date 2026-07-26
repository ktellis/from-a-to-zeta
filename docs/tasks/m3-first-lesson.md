# Milestone 3 — First complete lesson

**Status:** Planned  
**Depends on:** [m2-content-architecture](m2-content-architecture.md)  
**Lesson:** Complex Numbers as Points and Arrows

## Goal

One representative lesson end-to-end: prose + interactive SVG + experiments + ζ connection. This validates the whole platform.

## Deliver

### Content
- Full lesson MDX following: Motivation → Intuition → Definition → Visualization → Experiment → Worked Example → Optional Proof → Connection to ζ
- Learning goal + prerequisites listed

### Visualization (React + SVG)
- Draggable \(z = a + bi\) on the plane
- Sliders / numeric inputs for \(a\), \(b\)
- Magnitude \(|z|\) and argument \(\arg z\)
- Rectangular and polar readouts
- Second complex number \(w\); show \(zw\) as rotation + scaling
- Reset control; keyboard-usable controls
- Respect `prefers-reduced-motion`

### Engineering
- Pure math in `src/lib/complex.ts`
- Vitest coverage for arithmetic used by the viz
- Mobile-usable layout

### Closing beat
> Later, ζ takes \(s = \sigma + it\). Understanding size and rotation is essential for what \(n^{-s}\) does.

## Do not

- Domain coloring, zeta partial sums, or other playgrounds
- manim-web dependency for this lesson
- Claim numerical demos prove theorems

## Acceptance

- [ ] Lesson reachable from roadmap/chapter nav
- [ ] All listed interactions work on desktop and phone-sized viewports
- [ ] Math utilities tested
- [ ] Typecheck, tests, build pass
- [ ] Lesson status can be marked `complete` in curriculum data
