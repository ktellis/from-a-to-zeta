# Milestone 5 — Zeta preview

**Status:** Planned  
**Depends on:** [m1-foundation](m1-foundation.md) (can ship after M3; does not require M4 finished)

## Goal

An optional early destination for curiosity: experiment with partial sums of ζ before every prerequisite is complete — clearly labeled as a **preview**.

## Deliver

Interactive approximation:

\[
\zeta(s) \approx \sum_{n=1}^{N} \frac{1}{n^{s}}
\]

- Controls for \(s\) (start real \(s > 1\); complex later if stable)
- Control for \(N\)
- Honest labeling: Dirichlet series region vs continuation (do not pretend this is the full ζ)
- Linked from Home (“Explore the zeta function”) and/or Roadmap

## Acceptance

- [ ] Preview is reachable without completing all early chapters
- [ ] UI never presents numerics as a proof of RH
- [ ] `src/lib` helpers tested for the partial-sum path used
