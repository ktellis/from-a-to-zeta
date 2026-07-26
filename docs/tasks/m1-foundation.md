# Milestone 1 — Foundation

**Status:** Next up  
**Depends on:** nothing  
**Blocks:** M2, M3

## Goal

Create a clean educational framework shell — not the full curriculum, not advanced visualizations.

## Deliver

- Vite + React + TypeScript app
- React Router
- Global layout (header, sidebar/nav, footer as needed)
- Responsive styling (welcoming, mathematical — not dense textbook)
- Home page (mission, path preview, Start learning, GitHub link, status)
- Roadmap page (full high-level sequence; unfinished marked `planned`)
- Placeholder chapter page (driven by curriculum data)
- Placeholder lesson page (layout only; light placeholder prose)
- `src/content/curriculum.ts` as **sole** nav/roadmap source
- Basic Vitest tests (e.g. curriculum integrity: unique slugs, valid prerequisite ids)
- README (run, build, contribute)
- Optional: seed `.cursor/rules/project.mdc` (see [94-cursor-rules.md](94-cursor-rules.md))

## Do not

- Complex-plane visualization
- Full MDX lesson library
- Playground, auth, backend, CMS, analytics
- Empty folders for every future viz
- Deploy / push unless asked

## Acceptance

- [ ] `npm run dev` works
- [ ] Home → Roadmap → Chapter → Lesson navigation works
- [ ] Changing curriculum data updates roadmap/nav without editing page components
- [ ] `npm test`, typecheck, and `npm run build` pass
- [ ] Usable on a narrow mobile viewport

## Notes

Populate the roadmap with the **complete** chapter sequence from `MASTER.md`, but mark unfinished material `planned`. Include one example chapter and one example lesson so layouts are real.
