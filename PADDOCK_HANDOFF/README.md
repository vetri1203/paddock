# PADDOCK — Motorsport Intelligence Platform

**Beyond the race. Into the data.**

PADDOCK is a motorsport intelligence workspace that turns Formula 1 race data into understandable, interactive and engineering-grade insight. It is designed to feel like a professional race engineering workstation: dense, precise, fast and honest about what the data can and cannot prove.

> PADDOCK is an independent project. It is not affiliated with, endorsed by, or an official product of Formula 1, the FIA, any team or any driver. Formula 1 and related marks are trademarks of Formula One Licensing B.V.

---

## Status of this deliverable

The application is implemented at the workspace root as an **MVP vertical slice**: nine routes, real Jolpica and OpenF1 data, server-side validation and caching, deterministic simulation, CSV export and a responsive UI.

This folder remains the authoritative product, architecture, design and agent handoff. It is not the application.

- `DESIGN/design.html` is a standalone **design reference**, not production software.
- It uses clearly labelled placeholder structure and makes no external API calls.
- Task status is tracked in `TASKS/AGENT_TASKS.md`; remaining work is listed in `HANDOFF/AGENT_HANDOFF.md`.
- The application has known gaps (no live timing, no telemetry overlay, no deployment). Do not present it as feature-complete.

---

## What PADDOCK is

PADDOCK combines historical Formula 1 results with session-level data — laps, stints, pit stops, weather, race control and, where the provider supports it, telemetry. It gives users a single place to:

- understand a race weekend and its championship context;
- compare drivers and constructors with defensible metrics;
- inspect telemetry where coverage exists;
- study tyre strategy and pit timing;
- run transparent, deterministic what-if simulations;
- produce engineering-style reports.

Every analytical feature must declare its **data source, calculation method, units, missing-data behaviour and limitations**. PADDOCK does not publish decorative charts or invented statistics.

## Product modules

| # | Module | Purpose | Primary data |
|---|---|---|---|
| 1 | **Overview** | Season context, standings, latest race, data freshness | Jolpica + OpenF1 |
| 2 | **Drivers** | Profiles, results, qualifying, consistency, teammate comparison | Jolpica + OpenF1 laps |
| 3 | **Constructors** | Team standings, driver contribution, season trends | Jolpica |
| 4 | **Race Sessions** | Weekend and session exploration, classifications, lap context | Jolpica + OpenF1 |
| 5 | **Telemetry** | Speed, throttle, brake, gear, RPM, DRS where available | OpenF1 `car_data` |
| 6 | **Strategy** | Stints, compounds, pit stops, pit loss, undercut analysis | OpenF1 + Jolpica |
| 7 | **Simulator** | Deterministic pit and tyre scenarios with explicit assumptions | Derived from observed data |
| 8 | **Circuits** | Circuit profiles, history, sector context, verified geometry only | Jolpica + verified geometry source |
| 9 | **Reports** | Engineering summaries and export-friendly analysis | Composed from above |

## Technical stack

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript (strict) |
| UI | React |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Charts | Apache ECharts |
| Server state | TanStack Query |
| Client state | Zustand only where cross-module UI state requires it |
| Validation | Zod |
| Unit tests | Vitest |
| E2E tests | Playwright |
| Initial hosting | Vercel free tier (limits to be re-verified before launch) |

No database, authentication or paid infrastructure is part of the MVP. Do not add one without an approved requirement.

## Architecture in one paragraph

External providers are reached **only** from server-side adapters. Raw payloads are validated with Zod, normalised into canonical domain models, and exposed through internal typed services. Analytics and simulation consume domain models, never provider response shapes. The UI consumes internal services and never calls a third-party API directly. Full detail: `ARCHITECTURE/ARCHITECTURE.md`.

```
Provider → adapter → Zod validation → normaliser → domain model
        → analytics / simulation → internal service → React UI
```

## Data sources

| Provider | Role | Verified constraints |
|---|---|---|
| **Jolpica F1** | History: seasons, calendar, results, qualifying, sprint, standings, circuits, laps, pit stops | No auth; custom User-Agent required; 4 req/s burst, 500 req/hour; **non-commercial licence (CC BY-NC-SA 4.0)** |
| **OpenF1** | Session detail: sessions, drivers, laps, intervals, positions, pit, stints, weather, race control, car data, location | Free **historical from 2023**; real-time requires a paid subscription; 3 req/s; no auth for historical data |
| **FastF1** | Optional offline research and validation only | Python library; not a runtime dependency |

These findings were verified against live documentation on **2026-12-11**. The full capability matrix, including unverified items, is in `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`. Re-verify before implementation — providers change.

> **Licensing warning:** Jolpica's free tier is non-commercial. If PADDOCK is ever monetised, a commercial licence and/or a different data source is required. This is a product constraint, not a technical detail.

## Design direction

A dark, premium engineering workstation — not a sports blog and not a gaming dashboard. Racing red is a controlled accent, not the default chart colour. Information density is high but labelled: every number carries a unit, a source and a freshness indicator.

- Tokens, typography and components: `DESIGN/DESIGN_SYSTEM.md`
- Layouts, interaction patterns, states and accessibility: `DESIGN/DESIGN_GUIDELINES.md`
- Live visual reference: `DESIGN/design.html`

## How to use this package

### If you are a human reviewer

1. Open `DESIGN/design.html` in a browser. It is self-contained.
2. Read `PRODUCT_VISION.md` and `PRODUCT_REQUIREMENTS.md`.
3. Read `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md` before approving any data work.
4. Check `HANDOFF/KNOWN_LIMITATIONS.md` so you approve the right MVP.
5. Assign `F1-000` only. Approve later tasks one at a time.

### If you are a coding agent

Read in this order:

1. `AGENT/OPENCODE_MASTER_PROMPT.md`
2. `AGENT/AGENT_RULES.md`
3. `AGENT/TASK_EXECUTION_WORKFLOW.md`
4. `ARCHITECTURE/ARCHITECTURE.md`
5. `ARCHITECTURE/DATA_DICTIONARY.md`
6. `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`
7. `DESIGN/DESIGN_SYSTEM.md`
8. `TASKS/AGENT_TASKS.md` — find your assigned task
9. `HANDOFF/AGENT_HANDOFF.md` — current state

Then produce a plan and **stop for approval**. Do not implement an unassigned or unapproved task.

## Package map

```
PADDOCK_HANDOFF/
├── README.md                          ← you are here
├── PRODUCT_VISION.md                  ← why PADDOCK exists
├── PRODUCT_REQUIREMENTS.md            ← functional and non-functional requirements
├── ARCHITECTURE/
│   ├── ARCHITECTURE.md                ← system design, boundaries, caching, deployment
│   ├── DATA_DICTIONARY.md             ← entities, fields, units, provenance
│   ├── DATA_PROVIDER_RESEARCH.md      ← verified provider capabilities and gaps
│   ├── ANALYTICS_SPECIFICATION.md     ← metric definitions and formulas
│   └── SIMULATION_METHODOLOGY.md      ← deterministic simulation model v1
├── DESIGN/
│   ├── DESIGN_SYSTEM.md               ← tokens, type, components, motion
│   ├── DESIGN_GUIDELINES.md           ← layouts, charts, states, accessibility
│   ├── design.html                    ← standalone interactive reference
│   └── assets/
│       ├── paddock-logo.svg
│       └── icons.svg
├── AGENT/
│   ├── OPENCODE_MASTER_PROMPT.md      ← master instruction for coding agents
│   ├── AGENT_RULES.md                 ← hard rules
│   ├── TASK_EXECUTION_WORKFLOW.md     ← plan → approve → build → validate → hand off
│   └── HANDOFF_TEMPLATE.md            ← completion report template
├── TASKS/
│   ├── AGENT_TASKS.md                 ← dependency-aware backlog (41 entries)
│   └── TASK_TEMPLATE.md               ← per-task contract
└── HANDOFF/
    ├── AGENT_HANDOFF.md               ← current state and next action
    ├── DECISIONS.md                   ← decisions and reasoning
    └── KNOWN_LIMITATIONS.md           ← data, model, hosting and prototype limits
```

## How to continue implementation

The MVP is already running at the workspace root. To continue:

1. Read `HANDOFF/AGENT_HANDOFF.md` for the current state and known deviations.
2. Read `TASKS/AGENT_TASKS.md` and choose a `REVIEW` or `NOT STARTED` task.
3. Inspect the repository and the relevant specification.
4. Produce a plan for that task only and wait for approval.
5. Implement, validate, and update the task and handoff files.

Do not restart from F1-000 or rebuild completed modules. The task file is authoritative, not the route list.

## Ground rules

- Missing data stays `null`. It is never zero, never inferred silently, never invented.
- Observed, derived, estimated and simulated values are labelled distinctly.
- Provider payloads are validated before use and never leak into components.
- No secrets in the repository, no `.env` contents printed, no credentials in the browser.
- No unnecessary dependencies. Every addition needs a written reason.
- Accessibility is a requirement, not a polish task.
- Do not claim tests passed unless they were run and the output is shown.
