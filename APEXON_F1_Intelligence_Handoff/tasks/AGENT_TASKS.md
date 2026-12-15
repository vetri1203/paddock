# APEXON | Task Backlog

Status values: NOT STARTED / PLANNED / APPROVED / IN PROGRESS / BLOCKED / REVIEW / DONE.

## Phase 0: Discovery
- [ ] F1-000: Repository and provider discovery. Verify current API docs, coverage, quotas, terms and response samples. Output a concise discovery report. No code changes.
- [ ] F1-000A: Approve product architecture, domain model, design tokens and MVP boundary.

## Phase 1: Foundation
- [ ] F1-001: Initialise or inspect Next.js App Router + strict TypeScript foundation. Preserve existing repo state.
- [ ] F1-002: Configure Tailwind, shadcn/ui and APEXON design tokens.
- [ ] F1-003: Build responsive application shell, sidebar, command bar and route layout.
- [ ] F1-004: Build shared loading, empty, error, partial-coverage and data-provenance components.
- [ ] F1-005: Add test, lint, typecheck and build scripts; CI if approved.

## Phase 2: Provider/data layer
- [ ] F1-006: Implement typed Jolpica HTTP adapter with timeout and safe errors.
- [ ] F1-007: Implement typed OpenF1 HTTP adapter with timeout and safe errors.
- [ ] F1-008: Add Zod schemas for verified provider responses.
- [ ] F1-009: Implement normalisers and canonical domain models.
- [ ] F1-010: Implement server cache, request coalescing, bounded concurrency and rate-limit handling.
- [ ] F1-011: Add provider integration tests using recorded, sanitised fixtures.

## Phase 3: Core analytics
- [ ] F1-012: Season, meeting, session and race selector flow.
- [ ] F1-013: Race Control Center with real standings/results and provenance.
- [ ] F1-014: Driver profile and performance analysis.
- [ ] F1-015: Driver comparison with lap/sector pace where data exists.
- [ ] F1-016: Constructor comparison and season trends.
- [ ] F1-017: Circuit intelligence and track visualisation where geometry is available.

## Phase 4: Telemetry
- [ ] F1-018: Session coverage discovery and telemetry availability UI.
- [ ] F1-019: Lap selector and telemetry data service.
- [ ] F1-020: Speed vs distance chart.
- [ ] F1-021: Throttle, brake, gear, RPM and DRS panels when available.
- [ ] F1-022: Driver overlay comparison with aligned distance/time and missing-data handling.

## Phase 5: Strategy
- [ ] F1-023: Stint and compound timeline.
- [ ] F1-024: Pit-stop analysis and pit loss comparisons.
- [ ] F1-025: Strategy insights with clearly stated evidence and caveats.

## Phase 6: Simulation
- [ ] F1-026: Define and document simulation model v1, inputs and assumptions.
- [ ] F1-027: Implement deterministic lap-time and pit-loss calculation core.
- [ ] F1-028: Implement tyre-age/degradation model with fitted or user-configurable parameters.
- [ ] F1-029: Add strategy scenario editor and validation.
- [ ] F1-030: Compare scenarios, show deltas and assumptions.
- [ ] F1-031: Add optional safety-car scenario only with transparent parameters.
- [ ] F1-032: Unit tests, reproducibility tests and historical sanity checks.

## Phase 7: Reports and production
- [ ] F1-033: CSV export for selected analysis.
- [ ] F1-034: PDF report generation if runtime limits permit.
- [ ] F1-035: Accessibility and responsive audit.
- [ ] F1-036: Performance, caching and bundle audit.
- [ ] F1-037: Security and dependency audit.
- [ ] F1-038: Vercel deployment and production smoke tests.

## Task contract
Each task must have: goal, scope, dependencies, files expected, acceptance criteria, tests, risks, out-of-scope items. One task should be independently reviewable. Do not combine unrelated tasks.
