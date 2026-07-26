# From A to ζ

**Start at A. Work your way to ζ.**

Interactive educational site: elementary math → complex analysis → the zeta function → the Riemann hypothesis.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173/

| Route | What |
|-------|------|
| `/` | Landing — animated critical-line path of \(\zeta(1/2+it)\) |
| `/app` | In-app home with table of contents |
| `/app/learn/complex-numbers` | Interactive complex plane |

## Docs

- **[MASTER.md](MASTER.md)** — product plan, stack, milestones
- **[docs/tasks/](docs/tasks/)** — milestone task breakdown

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local server |
| `npm run typecheck` | TypeScript |
| `npm test` | Vitest |
| `npm run generate:zeta-path` | Regenerate critical-line path samples |

## License

TBD
