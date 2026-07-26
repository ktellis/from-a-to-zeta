# Milestone 4 — First real chapter sequence

**Status:** Planned  
**Depends on:** [m3-first-lesson](m3-first-lesson.md)

## Goal

Fill an early chapter path with real lessons (not placeholders), ending at the geometric series identity that later feeds Euler-product intuition.

## Lessons to create

1. What numbers are
2. Prime factorization
3. Sequences
4. Infinite sums
5. Convergence
6. The geometric series

Final lesson should preview:

\[
\frac{1}{1-x} = 1 + x + x^2 + x^3 + \cdots
\]

and explicitly connect toward Euler products / ζ.

## Deliver

- MDX for each lesson (reuse M2/M3 patterns)
- At least one shared series visualization where it earns its keep
- Curriculum statuses updated (`draft` / `complete`)
- Tests for any new `src/lib/series` helpers

## Acceptance

- [ ] Sequence is walkable prev/next without dead ends
- [ ] Geometric series lesson is interactive enough to see convergence/divergence
- [ ] Each lesson includes a ζ-connection beat (even if light)
