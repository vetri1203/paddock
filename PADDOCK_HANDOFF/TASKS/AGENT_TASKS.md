# PADDOCK — Agent Task Backlog

Version: 1.0. Status values: `NOT STARTED`, `PLANNED`, `APPROVED`, `IN PROGRESS`, `BLOCKED`, `REVIEW`, `DONE`.

Each task is independently reviewable. Do not combine tasks. Every task must follow `AGENT/TASK_EXECUTION_WORKFLOW.md` and use `TASKS/TASK_TEMPLATE.md` for detail.

> Numbering note: this backlog adopts the agreed PADDOCK sequence. `F1-030A` preserves the optional safety-car scenario work that existed in the earlier backlog but is not part of the required baseline sequence. See `HANDOFF/DECISIONS.md` (ADR-002, ADR-003).

---

## Phase 0 — Discovery and approval

### F1-000 — Repository and provider discovery
- **Status:** DONE
- **Depends on:** none
- **Objective:** Establish repository reality and re-verify every provider capability before any code is written.
- **Scope:** Inspect the target repository, package manager and Git state. Verify Jolpica/OpenF1 endpoints, sample responses, coverage, pagination, rate limits, CORS, auth, terms and freshness. Re-check hosting limits. Produce a discovery report. **No code changes.**
- **Files likely:** `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`, `HANDOFF/AGENT_HANDOFF.md`
- **Acceptance:** Endpoint/coverage matrix with links and verification dates; licensing implications explicit; unresolved items listed; proposed MVP data contract; no repository edits.
- **Validation:** Document review only. No build.
- **Risks:** Provider drift; assuming free live data; missing licence constraints.

### F1-000A — Architecture and MVP boundary approval
- **Status:** DONE
- **Depends on:** F1-000
- **Objective:** Get explicit approval for architecture, domain model, design tokens, MVP boundary and provider strategy.
- **Scope:** Resolve discovery findings; confirm no database/auth; confirm telemetry is conditional; confirm non-commercial constraint; record decisions.
- **Files likely:** `HANDOFF/DECISIONS.md`, `HANDOFF/AGENT_HANDOFF.md`
- **Acceptance:** Approval recorded; open questions either resolved or accepted as limitations.
- **Validation:** Decision record review.
- **Risks:** Approving scope that the free data cannot support.

## Phase 1 — Foundation

### F1-001 — Application foundation
- **Status:** DONE
- **Depends on:** F1-000A
- **Objective:** A strict TypeScript Next.js App Router foundation that builds.
- **Scope:** Initialise or inspect the app; enable strict mode; configure Tailwind and base scripts; preserve existing repository state.
- **Files likely:** `package.json`, `tsconfig.json`, `next.config.*`, `tailwind.config.*`, `src/app/*`
- **Acceptance:** App builds; strict TypeScript; no `any`; scripts for typecheck/lint/test/build; no unapproved dependencies.
- **Validation:** `npm run typecheck`, `npm run lint`, `npm run build`
- **Risks:** Accidentally overwriting existing work; Node/Next version mismatch.

### F1-002 — PADDOCK design tokens
- **Status:** DONE
- **Depends on:** F1-001
- **Objective:** Implement the design tokens and typography from the design system.
- **Scope:** CSS variables, Tailwind theme mapping, fonts, base typography, focus ring, reduced-motion baseline.
- **Files likely:** `src/app/globals.css`, `tailwind.config.*`, `src/lib/fonts.ts`
- **Acceptance:** Tokens match `DESIGN_SYSTEM.md`; no hard-coded hex outside token definitions; fonts load; contrast notes retained.
- **Validation:** Typecheck, lint, build, visual comparison with `design.html`.
- **Risks:** Font loading failures; token drift from the spec.

### F1-003 — Application shell and navigation
- **Status:** DONE
- **Depends on:** F1-002
- **Objective:** Responsive shell with sidebar, command bar, routes and mobile drawer.
- **Scope:** The nine product routes; active nav; skip link; keyboard drawer; 232 px sidebar; 64 px bar; 1600 px content.
- **Files likely:** `src/app/layout.tsx`, `src/components/shell/*`, route placeholders
- **Acceptance:** All nine routes reachable; keyboard and `Escape` work; `aria-current` set; usable at 360 px with no page-level horizontal scroll.
- **Validation:** Typecheck, lint, build; manual keyboard and responsive check.
- **Risks:** Drawer focus management; route placeholder sprawl.

### F1-004 — Shared loading, error and empty states
- **Status:** DONE
- **Depends on:** F1-003
- **Objective:** Reusable state components used consistently across modules.
- **Scope:** Skeleton, empty, error, partial-coverage, rate-limited, provenance badge, data-freshness indicator.
- **Files likely:** `src/components/states/*`, `src/components/data/*`
- **Acceptance:** Each state has text explaining what/why/next; live regions correct; no colour-only signalling; reduced motion respected.
- **Validation:** Unit/component tests; keyboard check.
- **Risks:** States that look decorative but convey no recovery path.

### F1-005 — Test infrastructure
- **Status:** REVIEW
- **Depends on:** F1-001
- **Objective:** Working unit, component and E2E test setup.
- **Scope:** Vitest config, Playwright config, sample tests, scripts, optional CI (only if approved).
- **Files likely:** `vitest.config.*`, `playwright.config.*`, `tests/*`, CI file if approved
- **Acceptance:** Sample unit and E2E tests run; scripts documented; no paid CI service.
- **Validation:** `npm test`, `npx playwright test`
- **Risks:** Browser install issues; flaky first test.

## Phase 2 — Provider and data layer

### F1-006 — Jolpica provider adapter
- **Status:** DONE
- **Depends on:** F1-000A, F1-005
- **Objective:** Typed, safe HTTP adapter for Jolpica.
- **Scope:** Base client, custom User-Agent, timeouts, error mapping, 429 handling, pagination helper, query builders.
- **Files likely:** `src/providers/jolpica/*`, `src/lib/http/*`
- **Acceptance:** Mocked tests cover 200, 404, 429 with `Retry-After`, 5xx, timeout, malformed JSON, pagination cap.
- **Validation:** `npm test -- jolpica`
- **Risks:** User-Agent omissions; assuming max limit beyond 100.

### F1-007 — OpenF1 provider adapter
- **Status:** DONE
- **Depends on:** F1-000A, F1-005
- **Objective:** Typed, safe HTTP adapter for OpenF1.
- **Scope:** Base client, filters, timeout, error mapping, 3 req/s enforcement, **404 = no data** handling.
- **Files likely:** `src/providers/openf1/*`
- **Acceptance:** 404 maps to `NoData`; 429 maps to `RateLimited`; comparison operators are encoded safely; no auth assumed.
- **Validation:** `npm test -- openf1`
- **Risks:** Treating 404 as a crash; exceeding 3 req/s during fan-out.

### F1-008 — External data schemas
- **Status:** REVIEW
- **Depends on:** F1-006, F1-007
- **Objective:** Zod schemas for every provider payload used by the MVP.
- **Scope:** Seasons, races, results, qualifying, sprint, standings, circuits, laps, pit stops; OpenF1 sessions, drivers, laps, stints, pit, weather, race control, car data, intervals, position, results.
- **Files likely:** `src/providers/*/schemas.ts`, `tests/fixtures/*`
- **Acceptance:** Sanitised fixtures validate; unknown fields tolerated where safe; required fields explicit; no invented fields.
- **Validation:** Contract tests against fixtures.
- **Risks:** Schema drift; over-strict schemas breaking on provider additions.

### F1-009 — Domain normalisation
- **Status:** DONE
- **Depends on:** F1-008
- **Objective:** Map validated payloads to canonical domain models.
- **Scope:** IDs, enums, units, null preservation, provenance, coverage, driver-number mapping.
- **Files likely:** `src/domain/*`, `src/providers/*/normalise.ts`
- **Acceptance:** Missing values stay null; units normalised; unknown enums map to `unknown`; mapping tests pass.
- **Validation:** Unit tests per entity.
- **Risks:** Silent defaults; season-scoped driver-number mistakes.

### F1-010 — Caching and request deduplication
- **Status:** REVIEW
- **Depends on:** F1-006, F1-007
- **Objective:** Server-side cache, in-flight coalescing, bounded concurrency and backoff.
- **Scope:** TTL config, canonical keys, LRU, per-provider limiters, retry policy.
- **Files likely:** `src/lib/http/cache.ts`, `rate-limit.ts`, `retry.ts`
- **Acceptance:** Identical concurrent requests make one upstream call; 429 honours `Retry-After`; limits are configurable and tested.
- **Validation:** Unit tests with fake timers.
- **Risks:** Memory growth from telemetry caching; serverless cache assumptions.

### F1-011 — Provider integration tests
- **Status:** NOT STARTED
- **Depends on:** F1-008, F1-009, F1-010
- **Objective:** Prove the data layer behaves under real payload shapes and failure modes.
- **Scope:** Fixture-driven adapter + normaliser + cache tests; pagination; duplicates; truncation.
- **Files likely:** `tests/providers/*`
- **Acceptance:** Failure paths covered; fixtures labelled with source/date; no live network required.
- **Validation:** `npm test`
- **Risks:** Fixtures becoming stale without a refresh note.

## Phase 3 — Core analytics and modules

### F1-012 — Shared data selectors
- **Status:** DONE
- **Depends on:** F1-009, F1-011
- **Objective:** One selection and query layer for season, meeting, session, driver and comparisons.
- **Scope:** URL state, dependent resets, validation, server-side loaders, TanStack Query keys.
- **Files likely:** `src/services/seasons.ts`, `sessions.ts`, `features/*/hooks`
- **Acceptance:** Deep links work; invalid params recover; changing season resets dependants; no duplicate fetching.
- **Validation:** Unit tests; manual deep-link matrix.
- **Risks:** State duplication between URL and store.

### F1-013 — Race overview
- **Status:** DONE
- **Depends on:** F1-012
- **Objective:** Implement the Overview module with real standings, recent results and freshness.
- **Scope:** Season context, standings, latest race, calendar state, availability indicators, points progression.
- **Files likely:** `src/app/page.tsx`, `src/features/overview/*`
- **Acceptance:** No placeholder values; every panel sourced; missing data states; mobile layout.
- **Validation:** E2E: select season → see standings and latest race.
- **Risks:** N+1 provider calls; empty pre-season states.

### F1-014 — Driver analysis
- **Status:** DONE
- **Depends on:** F1-012
- **Objective:** Driver profile, results, qualifying and defined pace/consistency metrics.
- **Scope:** Profile, points progression, results table, distributions, AN-001/003/006/007/008.
- **Files likely:** `src/app/drivers/*`, `src/features/drivers/*`, `src/analytics/*`
- **Acceptance:** Metrics follow the spec; sample sizes shown; nulls handled; tests for formulas.
- **Validation:** Unit tests + E2E driver route.
- **Risks:** Comparing across sessions; missing qualifying phases.

### F1-015 — Driver comparison
- **Status:** DONE
- **Depends on:** F1-014
- **Objective:** Two-driver comparison with valid scope and explicit sample sizes.
- **Scope:** AN-002, AN-004, AN-005; session-scoped comparisons; shared scales.
- **Files likely:** `src/features/drivers/compare/*`
- **Acceptance:** Cross-session comparison rejected; sign convention shown; insufficient sample explained.
- **Validation:** Unit + component tests.
- **Risks:** Misleading visual comparison; colour-only driver identity.

### F1-016 — Constructor analysis
- **Status:** DONE
- **Depends on:** F1-012, F1-014
- **Objective:** Constructor standings, trends, driver contribution and comparison.
- **Scope:** Points progression, contribution breakdown, qualifying comparison, results.
- **Files likely:** `src/app/constructors/*`, `src/features/constructors/*`
- **Acceptance:** Totals reconcile with standings; contribution sums correctly; missing rounds handled.
- **Validation:** Reconciliation test; E2E.
- **Risks:** Mid-season team changes; historical naming differences.

### F1-017 — Circuit intelligence
- **Status:** DONE
- **Depends on:** F1-012
- **Objective:** Circuit profiles, history and verified data only.
- **Scope:** Profile, event history, lap records where verified, performance context.
- **Files likely:** `src/app/circuits/*`, `src/features/circuits/*`
- **Acceptance:** No synthetic geometry; unavailable geometry is labelled; lap records carry session/date.
- **Validation:** Unit tests for record selection; E2E.
- **Risks:** Mistaking a telemetry trace for circuit geometry.

### F1-018 — Data coverage indicators
- **Status:** REVIEW
- **Depends on:** F1-012, F1-007
- **Objective:** Per-session, per-domain coverage reporting.
- **Scope:** Coverage checks for results/laps/telemetry/location/stints/pit/weather/race control; UI badges and notices.
- **Files likely:** `src/services/coverage.ts`, `src/components/data/DataCoverageBadge.tsx`
- **Acceptance:** Coverage is not a single boolean; checks are cached; no heavy payload fetched just to test availability.
- **Validation:** Unit tests; manual per-session matrix.
- **Risks:** Expensive coverage probes; provider 404 handling.

## Phase 4 — Telemetry

### F1-019 — Telemetry data service
- **Status:** DONE
- **Depends on:** F1-009, F1-012, F1-018
- **Objective:** Fetch, validate, cache and shape car data for a selected session/driver/lap.
- **Scope:** Bounded queries, sample cap, caching, distance/time alignment preparation.
- **Files likely:** `src/services/telemetry.ts`, `src/domain/telemetry.ts`
- **Acceptance:** No data beyond coverage; sample caps enforced; alignment method documented; tests for empty and partial channels.
- **Validation:** Unit tests with fixtures; cache test.
- **Risks:** Memory pressure; timestamp-only data requiring derived distance.

### F1-020 — Speed visualisation
- **Status:** DONE
- **Depends on:** F1-019
- **Objective:** Speed trace against distance or time with inspection.
- **Scope:** Chart wrapper, units, tooltip, missing markers, table fallback.
- **Files likely:** `src/components/charts/SpeedTrace.tsx`
- **Acceptance:** Unit labels; accessible fallback; no misleading interpolation; reduced motion.
- **Validation:** Component test; visual check with fixture.
- **Risks:** Overplotting; axis unit mistakes.

### F1-021 — Throttle and brake visualisation
- **Status:** DONE
- **Depends on:** F1-020
- **Objective:** Additional telemetry channels with verified semantics.
- **Scope:** Throttle percent, brake normalised state, plus gear, RPM and DRS discrete states where available; channel availability reporting.
- **Files likely:** `src/components/charts/TelemetryChannels.tsx`
- **Acceptance:** Brake semantics documented and tested; missing channels hidden with explanation; DRS mapped from verified codes.
- **Validation:** Unit tests for mapping; visual check.
- **Risks:** Treating brake 100/0 as a percentage; unknown DRS codes.

### F1-022 — Lap and driver comparison charts
- **Status:** DONE
- **Depends on:** F1-020, F1-021
- **Objective:** Distance-aligned overlay of two laps/drivers.
- **Scope:** Alignment, delta trace, shared axes, legend, missing-data breaks.
- **Files likely:** `src/features/telemetry/*`
- **Acceptance:** Alignment method exposed; delta sign explained; unmatched samples handled; table fallback.
- **Validation:** Fixture-based unit tests; E2E comparison.
- **Risks:** Comparing different circuit layouts; silent resampling.

## Phase 5 — Strategy

### F1-023 — Strategy data service
- **Status:** DONE
- **Depends on:** F1-009, F1-012
- **Objective:** Normalise stints, pit events, compounds and race-control context.
- **Scope:** Stint boundaries, tyre age, duration kinds, SC/VSC periods, validation.
- **Files likely:** `src/services/strategy.ts`, `src/domain/strategy.ts`
- **Acceptance:** Duration kinds preserved; unknown compounds preserved; race-control periods parsed safely.
- **Validation:** Unit tests with fixtures.
- **Risks:** Conflating provider duration fields; red-flag stints.

### F1-024 — Stint and pit-stop visualisation
- **Status:** DONE
- **Depends on:** F1-023
- **Objective:** Compound timeline and pit-event display.
- **Scope:** Stint timeline, pit table, tyre-age labels, pit markers.
- **Files likely:** `src/components/charts/StintTimeline.tsx`, `PitStopTimeline.tsx`
- **Acceptance:** Compound has text label; missing duration shown as missing; duration kind visible.
- **Validation:** Component tests; visual check.
- **Risks:** Colour-only compounds; misleading pit ranking.

### F1-025 — Strategy comparison
- **Status:** REVIEW
- **Depends on:** F1-023, F1-024
- **Objective:** Compare drivers/strategies with evidence-linked observations.
- **Scope:** Pace by stint, pit-cycle change, undercut classification, caveats.
- **Files likely:** `src/features/strategy/*`, `src/analytics/strategy.ts`
- **Acceptance:** Observed vs derived separated; every insight cites data; undercut limits stated.
- **Validation:** Unit tests for AN-011/012/013; E2E.
- **Risks:** Causal overclaiming.

## Phase 6 — Simulation

### F1-026 — Simulation foundation
- **Status:** DONE
- **Depends on:** F1-009, F1-025
- **Objective:** Pure simulation module skeleton with version and types.
- **Scope:** Input/result types, version constant, validation boundaries, no UI.
- **Files likely:** `src/simulation/model.ts`, `inputs.ts`, `version.ts`
- **Acceptance:** No I/O; no randomness; types match methodology; unit test harness exists.
- **Validation:** `npm test -- simulation`
- **Risks:** Importing React or services into the model.

### F1-027 — Simulation input model
- **Status:** DONE
- **Depends on:** F1-026
- **Objective:** Bounded, validated scenario inputs with defaults.
- **Scope:** Zod schema, ranges, defaults, canonical serialisation.
- **Files likely:** `src/simulation/inputs.ts`
- **Acceptance:** Out-of-range rejected; defaults documented; canonical JSON stable.
- **Validation:** Boundary tests.
- **Risks:** Silent clamping.

### F1-028 — Tyre degradation assumptions
- **Status:** DONE
- **Depends on:** F1-027
- **Objective:** Implement the linear tyre-age effect and its assumptions.
- **Scope:** Age calculation per stint, slope application, no compound-specific behaviour in v1.
- **Files likely:** `src/simulation/model.ts`
- **Acceptance:** Age formula matches methodology; zero slope works; tests cover stint transitions.
- **Validation:** Arithmetic tests.
- **Risks:** Off-by-one in tyre age; double-counting degradation.

### F1-029 — Pit-stop scenario calculations
- **Status:** DONE
- **Depends on:** F1-027, F1-028
- **Objective:** Deterministic one-stop and no-stop totals.
- **Scope:** Pit lap handling, pit loss, lap times, total time.
- **Files likely:** `src/simulation/model.ts`
- **Acceptance:** Worked example from the methodology passes; boundary pit laps tested.
- **Validation:** Unit tests.
- **Risks:** Including the pit lap incorrectly.

### F1-030 — Strategy scenario comparison
- **Status:** DONE
- **Depends on:** F1-029
- **Objective:** Compare two scenarios with explicit deltas.
- **Scope:** Delta semantics, shared assumptions, UI-ready comparison result.
- **Files likely:** `src/simulation/compare.ts`, `src/features/simulator/*`
- **Acceptance:** Sign convention labelled; assumption changes identified; no "winner" language.
- **Validation:** Unit + component tests.
- **Risks:** Comparing scenarios with different baselines.

### F1-030A — Optional safety-car scenario (optional, not baseline)
- **Status:** NOT STARTED
- **Depends on:** F1-030
- **Objective:** Add a safety-car scenario only with transparent, user-visible parameters.
- **Scope:** Explicit SC probability/duration inputs; deterministic scenario variants; no hidden stochastic model.
- **Files likely:** `src/simulation/scenario.ts`, `src/features/simulator/*`
- **Acceptance:** Parameters visible and bounded; result labelled conditional; model version bumped; methodology updated.
- **Validation:** Same as F1-030 plus scenario tests.
- **Risks:** Implying prediction; adding complexity before the base model is validated. **Do not start without explicit approval.**

### F1-031 — Simulation reproducibility
- **Status:** DONE
- **Depends on:** F1-027, F1-030
- **Objective:** Same inputs and version produce identical output, with a scenario hash.
- **Scope:** Canonical JSON, SHA-256 hash, version display, stored-result behaviour.
- **Files likely:** `src/simulation/hash.ts`, `src/simulation/version.ts`
- **Acceptance:** Hash stable across processes; results display version and hash; mismatch handled.
- **Validation:** Determinism tests across runs.
- **Risks:** Key ordering instability; locale-dependent numbers.

### F1-032 — Simulation validation
- **Status:** REVIEW
- **Depends on:** F1-028, F1-029, F1-030, F1-031
- **Objective:** Prove the model is correct within its stated assumptions.
- **Scope:** Arithmetic, property, boundary, reproducibility and historical sanity checks; documented errors.
- **Files likely:** `tests/simulation/*`, `HANDOFF/KNOWN_LIMITATIONS.md`
- **Acceptance:** All tests pass; historical checks report error without tuning to fit; limitations documented.
- **Validation:** `npm test -- simulation`
- **Risks:** Presenting a limited model as accurate.

## Phase 7 — Reports and production

### F1-033 — Engineering reports
- **Status:** DONE
- **Depends on:** F1-013, F1-014, F1-016, F1-024, F1-032
- **Objective:** Assembled race/driver/constructor/strategy reports from loaded analysis.
- **Scope:** Report sections, provenance, methodology, limitations, print layout.
- **Files likely:** `src/app/reports/*`, `src/features/reports/*`
- **Acceptance:** Every report carries source/scope/timestamp; no demo values; charts have tables.
- **Validation:** E2E report generation.
- **Risks:** Stale data; missing limitations.

### F1-034 — Report export
- **Status:** DONE
- **Depends on:** F1-033
- **Objective:** CSV export and print-ready output.
- **Scope:** CSV of underlying tables; print CSS; PDF only if limits allow.
- **Files likely:** `src/features/reports/export.ts`
- **Acceptance:** CSV matches displayed data; units and headers included; no secrets or internal IDs beyond what is needed.
- **Validation:** Unit test CSV; manual print check.
- **Risks:** Mismatch between view and export.

### F1-035 — Accessibility review
- **Status:** REVIEW
- **Depends on:** F1-033
- **Objective:** Verify WCAG 2.2 AA on primary flows and fix approved issues.
- **Scope:** Keyboard, focus, landmarks, labels, contrast, charts, reduced motion, zoom, mobile drawer.
- **Files likely:** `src/components/*`, `src/app/*`, `tests/a11y/*`
- **Acceptance:** Checklist in `DESIGN_GUIDELINES.md` passes; known exceptions documented.
- **Validation:** Playwright + axe (if approved), manual keyboard and screen-reader pass.
- **Risks:** Automated tools missing real issues; scope creep into redesign.

### F1-036 — Performance optimisation
- **Status:** REVIEW
- **Depends on:** F1-035
- **Objective:** Meet the performance budgets in `PRODUCT_REQUIREMENTS.md`.
- **Scope:** Bundle splitting, chart lazy loading, cache hit ratio, request count, render profiling.
- **Files likely:** `next.config.*`, `src/components/charts/*`, `src/services/*`
- **Acceptance:** Measured before/after; budgets met or exceptions documented.
- **Validation:** Build output, Lighthouse/WebPageTest, provider request counts.
- **Risks:** Optimising without measurement.

### F1-037 — Security review
- **Status:** REVIEW
- **Depends on:** F1-036
- **Objective:** Harden the application before deployment.
- **Scope:** CSP and headers, input bounds, error leakage, dependency audit, secret scan, provider abuse controls.
- **Files likely:** `next.config.*`, `middleware.ts` (if needed), `package.json`
- **Acceptance:** No secrets in client output; headers set; dependency audit reviewed; error surfaces safe.
- **Validation:** `npm audit`, header check, manual review.
- **Risks:** Breaking charts with a strict CSP; unnecessary dependencies.

### F1-038 — Deployment and production readiness
- **Status:** NOT STARTED
- **Depends on:** F1-037
- **Objective:** Deploy to Vercel free tier and verify production behaviour.
- **Scope:** Environment configuration (names only), build, deploy, smoke tests, monitoring notes, rollback.
- **Files likely:** deployment config, `HANDOFF/AGENT_HANDOFF.md`, `HANDOFF/KNOWN_LIMITATIONS.md`
- **Acceptance:** Production build passes; smoke tests on all primary routes; free-tier limits documented; no billable resources enabled.
- **Validation:** Production smoke test checklist; logs review.
- **Risks:** Serverless timeouts; cold-start cache misses; provider limits in production.

---

## Dependency summary

```
F1-000 → F1-000A → F1-001 → F1-002 → F1-003 → F1-004
                         └→ F1-005 → F1-006 ┐
                                      F1-007 ┘→ F1-008 → F1-009 → F1-010 → F1-011
                                                                  └→ F1-012 → modules
F1-012 → F1-013 / F1-014 → F1-015 / F1-016 / F1-017 / F1-018
F1-018 → F1-019 → F1-020 → F1-021 → F1-022
F1-023 → F1-024 → F1-025
F1-026 → F1-027 → F1-028 → F1-029 → F1-030 → F1-030A (optional)
                                  └→ F1-031 → F1-032
F1-033 → F1-034
F1-035 → F1-036 → F1-037 → F1-038
```

## Backlog rules

1. Do not start a task whose dependency is not `DONE`.
2. Do not merge tasks to "save time".
3. Do not mark a task `DONE` without acceptance criteria and validation.
4. If a task reveals a missing prerequisite, propose a new task and stop.
5. Keep this file in sync with `HANDOFF/AGENT_HANDOFF.md`.
