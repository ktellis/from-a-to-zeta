# From A to ζ

**Start at A. Work your way to ζ.**

An interactive educational website that builds understanding from elementary ideas through complex analysis, the zeta function, and the precise statement of the Riemann hypothesis.

This file is the project master plan. Executable work is broken into milestones under [`docs/tasks/`](docs/tasks/).

---

## Critique of the ChatGPT plan (what we keep / cut)

### Keep (strong)
- **Platform before curriculum pile** — one complete vertical slice beats dozens of empty zeta demos.
- **Stack**: Vite + React + TypeScript + React Router + MDX + KaTeX + Vitest.
- **Viz in React (SVG first, Canvas if needed)** — accessible, testable, fits MDX; math in `src/lib`, rendering separate.
- **Lesson rhythm**: Motivation → Intuition → Definition → Visualization → Experiment → Worked Example → Optional Proof → Connection to ζ.
- **Three depths**: Intuition / Mathematics / Formalization (Lean optional later).
- **Curriculum as one data source** — roadmap, sidebar, prev/next, progress all generated from it.
- **Page types**: Home, Roadmap, Chapter, Lesson (Playground later).
- **Honest long roadmap** (Numbers → … → RH), with unfinished marked `planned`.
- **First real lesson**: Complex numbers as points/arrows (stress-tests math + UI + a11y).
- **Cursor rules** for project / math / visualization.
- **No backend, auth, CMS**; progress in `localStorage`.

### Cut or defer (weak / premature)
- **manim-web as the primary engine** — great for cinematic demos; weaker for MDX lessons, keyboard a11y, and pure-function tests. Demote to optional later (alongside Manim CE video).
- **Scaffolding every component file on day one** — empty `Theorem.tsx` / `domain-coloring/` trees create noise. Add components when a milestone needs them.
- **Playground + deploy in the first session** — after the first complete lesson.
- **Milestone 4–5 content** before Milestones 1–3 are real.
- **“Build everything ChatGPT listed”** — treat that tree as a target shape, not a create-all checklist.

### Keep from our earlier plan
- Fresh repo at [ktellis/from-a-to-zeta](https://github.com/ktellis/from-a-to-zeta) (not the Lean `Math` sandbox).
- **Minimal git**: few commits; **no push unless asked**.
- Lean later; Manim CE later.
- Editable curriculum / TOC — never hardcode nav separately from content.

---

## North star

| Principle | Meaning |
|-----------|---------|
| Framework first | Build the educational platform; then fill lessons |
| One leap at a time | Motivation before definition; one conceptual leap per lesson |
| Interactive | Learners change something and see math respond |
| Curriculum is data | One TypeScript source drives nav, roadmap, progress |
| Honest depth | Intuition available without proofs; math/formal layers optional |
| Math ≠ UI | Pure functions in `src/lib` with Vitest; visuals consume them |
| Minimal git | Verify locally; commit sparingly; push only on request |

---

## Stack (locked for v1)

| Layer | Choice |
|-------|--------|
| App | Vite + React + TypeScript |
| Routing | React Router |
| Lessons | MDX |
| Math notation | KaTeX |
| Visualizations | React + SVG (Canvas only if SVG is too slow) |
| Tests | Vitest (math + curriculum utilities) |
| Progress | `localStorage` |
| Hosting | Deferred (Vercel or GitHub Pages later) |

**Not in v1:** database, accounts, CMS, backend, manim-web as default viz, Lean in the UI.

---

## Educational pattern

Every lesson follows:

```text
Motivation → Intuition → Definition → Visualization → Experiment
  → Worked Example → Optional Proof → Connection to Zeta
```

Three depths of understanding:

```text
Intuition  →  Mathematics  →  Formalization (Lean, later)
```

---

## Page types

| Page | Role |
|------|------|
| Home | Mission, path preview, Start learning, Explore ζ (preview), status, GitHub |
| Roadmap | Full journey with goals, why, prerequisites, completion |
| Chapter | Lesson list for one chapter |
| Lesson | Full lesson rhythm + viz + nav |
| Playground | Free exploration — **after** first complete lesson |

---

## High-level roadmap (curriculum seed)

Editable later via `src/content/curriculum.ts`. Status starts as `planned` except where milestones complete work.

```text
Numbers
  → Infinity
  → Functions
  → Calculus
  → Complex Numbers
  → Complex Functions
  → Complex Analysis
  → Zeta
  → Analytic Continuation
  → Functional Equation
  → Zeros
  → Riemann Hypothesis
```

---

## Milestones (build order)

| # | Goal | Task doc |
|---|------|----------|
| M1 | Foundation: Vite/React app, shell, home, roadmap, placeholder chapter/lesson, curriculum data, tests, README | [m1-foundation.md](docs/tasks/m1-foundation.md) |
| M2 | Content architecture: MDX, KaTeX, lesson components, nav, zeta-connection + expandable proof blocks | [m2-content-architecture.md](docs/tasks/m2-content-architecture.md) |
| M3 | First complete lesson: Complex numbers as points/arrows + SVG viz + lib tests | [m3-first-lesson.md](docs/tasks/m3-first-lesson.md) |
| M4 | First real chapter sequence (numbers → geometric series) | [m4-first-chapter-sequence.md](docs/tasks/m4-first-chapter-sequence.md) |
| M5 | Early ζ preview playground (clearly labeled) | [m5-zeta-preview.md](docs/tasks/m5-zeta-preview.md) |

Deferred:

| Doc | Topic |
|-----|--------|
| [90-lean-later.md](docs/tasks/90-lean-later.md) | Lean formalization layer |
| [91-manim-later.md](docs/tasks/91-manim-later.md) | Optional manim-web / Manim CE cinematic exports |
| [92-deploy-later.md](docs/tasks/92-deploy-later.md) | Vercel / GitHub Pages |
| [93-playground-later.md](docs/tasks/93-playground-later.md) | General playgrounds |
| [94-cursor-rules.md](docs/tasks/94-cursor-rules.md) | `.cursor/rules` (can land in M1) |

---

## Curriculum data model

Single source of truth (do not hardcode sidebar separately):

```ts
export interface LessonDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  prerequisites: string[];
  status: "planned" | "draft" | "complete";
  difficulty: 1 | 2 | 3 | 4 | 5;
  estimatedMinutes: number;
}

export interface ChapterDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  zetaConnection: string;
  lessons: LessonDefinition[];
}
```

Drives: roadmap, sidebar, prev/next, progress, chapter pages, completion stats.

---

## First complete lesson (Milestone 3)

**Complex Numbers as Points and Arrows**

Must support:

1. Move \(z = a + bi\) (drag + sliders for \(a\), \(b\))
2. Show point on the plane
3. Magnitude and argument
4. Rectangular and polar forms
5. Multiply by another complex number
6. See multiplication as rotation + scaling

Close with a ζ connection: later \(\zeta\) takes \(s = \sigma + it\); size and rotation are how \(n^{-s}\) behaves.

---

## Target repo shape (grow into; do not create empty)

```text
from-a-to-zeta/
├── .cursor/rules/          # project, math-content, visualization, accessibility
├── public/
├── src/
│   ├── app/                # App, router, routes
│   ├── components/         # layout, lesson, math, visualization, ui (as needed)
│   ├── content/            # curriculum.ts, MDX chapters, glossary
│   ├── visualizations/     # feature folders when real
│   ├── hooks/
│   ├── lib/                # complex, series, zeta, formatting
│   ├── styles/
│   └── main.tsx
├── tests/
├── docs/                   # this plan + guides
├── README.md
└── package.json
```

Create files when a milestone needs them — not a hollow mirror of this tree.

---

## Definition of done — first build session (end of M1)

- [ ] App runs locally
- [ ] Home explains the mission
- [ ] Roadmap shows the full journey (mostly `planned`)
- [ ] Chapter page and lesson page layouts work from curriculum data
- [ ] KaTeX renders on the placeholder lesson (light)
- [ ] Desktop + narrow mobile nav usable
- [ ] Vitest + `tsc` + production build pass
- [ ] README covers run instructions
- [ ] Ready for M2/M3 — **not** a pile of disconnected demos

---

## Git discipline

- Build and verify before committing.
- Prefer few local commits per milestone.
- **Do not push** unless explicitly requested.

---

## How to use these docs

1. Read this `MASTER.md`.
2. Implement the next open milestone under `docs/tasks/`.
3. When curriculum titles/order change, update `curriculum.ts` and keep this roadmap section aligned.
