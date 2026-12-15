# PADDOCK

**Beyond the race. Into the data.**

Motorsport intelligence for Formula 1: championship context, driver and constructor analysis, session results, telemetry, strategy and deterministic what-if simulation.

This repository is the working implementation of the handoff in [`PADDOCK_HANDOFF/`](./PADDOCK_HANDOFF).

> Independent project. Not affiliated with Formula 1, the FIA, teams or drivers.

---

## Status

Implemented MVP vertical slice:

- Overview, Drivers, Constructors, Race Sessions, Telemetry, Strategy, Simulator, Circuits and Reports.
- Server-side Jolpica and OpenF1 adapters with Zod validation.
- Two-driver telemetry with automatic draw-in lap traces, detected corners and a synchronized lap replay.
- Race Replay tab: 1–6 drivers, lap-range playback, start/finish line, dominance-coloured track, stats graph and next-lap prefetch.
- F1 pit-stop loading states with a racing-tyre asset for route transitions, filters and lap prefetching.
- Real historical data: no fabricated placeholders.
- Deterministic simulation with visible assumptions, model version and scenario hashes.
- CSV export and print-ready race reports.
- Responsive dark workstation UI, keyboard navigation and reduced-motion support.

Not implemented:

- Live timing (OpenF1 real-time is a paid feature).
- Accounts, persistence or a database.
- Circuit geometry (no verified free source).
- Official FIA corner numbering and broadcast-style video; the app provides detected geometric corners and an animated telemetry replay.
- ERS/boost, battery and fuel data; OpenF1 and FastF1 do not publish these channels.
- Playwright E2E suite and deployment.

## Stack

Next.js App Router · React · TypeScript (strict) · Tailwind CSS · Apache ECharts · Zod · Vitest.

Server Components fetch through internal services. The browser never calls a provider directly.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Production:

```bash
npm run build
npm start
```

## Validate

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Data sources

| Provider | Used for | Constraints |
|---|---|---|
| Jolpica F1 | Seasons, races, results, qualifying, standings, circuits, pit stops | Custom User-Agent required; 4 req/s and 500 req/hour; **non-commercial licence** |
| OpenF1 | Sessions, drivers, laps, car data, stints, pit, weather | Historical data from 2023 only; 3 req/s; real-time is paid |

Historical responses are cached by Next.js. Provider failures render a recoverable error state. Missing values stay missing.

## Project structure

```
src/
├── app/                 routes and pages
├── components/          shell, UI primitives, charts
├── providers/           Jolpica and OpenF1 adapters + Zod schemas
├── domain/              canonical types
├── services/            internal data composition
├── analytics/           pure metrics
├── simulation/          deterministic model v1
└── lib/                 HTTP, formatting, parameters
tests/                   Vitest unit tests
PADDOCK_HANDOFF/         product, architecture, design and agent handoff
```

## Known constraints

- Jolpica's free tier is non-commercial. Do not monetise this build without a data licence.
- OpenF1 telemetry coverage varies by session; unavailable data is shown as unavailable.
- Circuit outlines are not drawn without verified geometry.
- The simulator is a scenario calculator, not a race prediction.
- The design reference is `PADDOCK_HANDOFF/DESIGN/design.html`; it is not production code.

See `PADDOCK_HANDOFF/HANDOFF/KNOWN_LIMITATIONS.md` for the full register.
