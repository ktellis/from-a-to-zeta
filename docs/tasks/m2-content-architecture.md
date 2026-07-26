# Milestone 2 — Content architecture

**Status:** Planned  
**Depends on:** [m1-foundation](m1-foundation.md)  
**Blocks:** M3

## Goal

Make lessons real documents: MDX + KaTeX + reusable lesson blocks, still without the full complex-plane viz.

## Deliver

- MDX pipeline for lesson content
- KaTeX via reusable `InlineMath` / `DisplayMath` (or MDX equivalents)
- Lesson components as needed: header, objectives, prerequisites, definition, callout, expandable proof, zeta-connection, lesson navigation
- Glossary hook (simple links ok; full glossary can be thin)
- Prev/next from curriculum data
- Expandable “Mathematics” / “Proof” sections (support three depths)
- `ZetaConnection` block component

## Do not

- Ship the full complex-plane interaction yet (that is M3)
- Author every chapter’s MDX — one example lesson is enough to prove the architecture

## Acceptance

- [ ] Example lesson renders MDX with KaTeX
- [ ] Proof/math sections can collapse/expand
- [ ] Zeta connection block renders consistently
- [ ] Prev/next match curriculum order
- [ ] Tests/typecheck/build still pass
