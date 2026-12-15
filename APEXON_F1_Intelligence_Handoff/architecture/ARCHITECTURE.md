# APEXON | Architecture & Technical Blueprint

## Product definition
APEXON is an independent motorsport data analysis and race-engineering exploration platform. It is not affiliated with, endorsed by, or an official product of Formula 1, FIA, teams, or drivers.

## Recommended stack
- Next.js App Router + React + TypeScript
- Tailwind CSS + shadcn/ui, with a custom APEXON design token layer
- Apache ECharts for analytical charts
- TanStack Query for client cache and request lifecycle
- Zustand only for cross-module UI state (selected season/session/driver/comparison)
- Zod for all external payload validation
- Vitest for unit/integration tests; Playwright for browser workflows
- Vercel first deployment; evaluate Cloudflare Workers if server-runtime constraints or usage economics justify it
- No database in MVP. Add Supabase/Postgres only for accounts, saved workspaces, and persistent simulations.

## Provider allocation
1. Jolpica F1 API: historical seasons, race schedules, race results, qualifying, sprint results, drivers, constructors, circuits and standings.
2. OpenF1 API: session metadata, laps, intervals, positions, car data, location, pit, stints, weather, race control and overtakes where available.
3. FastF1: optional offline Python research/validation tool. Do not make it a required runtime dependency in the first Vercel deployment.

Official docs to verify before implementation:
- https://openf1.org/docs/
- https://github.com/jolpica/jolpica-f1
- https://api.jolpi.ca/ergast/f1/
- https://docs.fastf1.dev/

## Provider policy
- Treat provider docs and actual responses as source of truth. Verify current endpoints, coverage, quotas, CORS, pagination, and terms before coding.
- Never assume all providers cover all years or all sessions.
- Detailed telemetry is available only when the selected session has it. Jolpica historical results must remain usable without telemetry.
- Never synthesize real-world values. Clearly distinguish observed, derived, estimated, simulated, and unavailable data.
- Do not scrape unofficial sources as a fallback without explicit approval.
- Respect rate limits with server-side caching, request coalescing, bounded concurrency, retry with exponential backoff and jitter, and a circuit breaker.
- Do not expose secrets. Public APIs may not require keys, but configuration must still be server-side where appropriate.

## Application architecture
Browser UI -> typed internal route/service layer -> provider adapters -> validation -> normalisers -> domain models -> analytics/simulation services -> UI.

UI components must not call external providers directly or depend on raw provider payloads.

## Domain model
Season, Meeting, Circuit, Session, Driver, Constructor, Lap, LapSector, TelemetrySample, Stint, PitStop, WeatherSample, RaceControlMessage, PositionSample, RaceResult, QualifyingResult, SimulationScenario, SimulationResult.

Use stable provider IDs plus internal canonical IDs. Keep source provenance and source timestamp where possible. Store units explicitly or encode them in names/types. Preserve missing values as null, not zero.

## Data quality
Every data view should expose:
- source/provider
- session and season scope
- coverage status
- units
- freshness / cache timestamp where relevant
- whether values are measured, derived, estimated or simulated

## Simulation principles
Simulation is a transparent model, not a prediction oracle.
- Deterministic baseline by default.
- Same inputs produce same outputs.
- Scenario inputs and assumptions are versioned.
- Separate measured baseline data from model parameters.
- Model pit loss, tyre-age effect, fuel effect, traffic and weather only when evidence/assumptions exist.
- If a parameter is unknown, expose the assumption and allow the user to change it.
- Add uncertainty ranges only when statistically justified.
- Never claim a scenario result is a real-world guaranteed outcome.
- Unit-test formulas and validate against selected historical sessions.

## Security and deployment
- Validate all query params with Zod.
- Bound user-controlled ranges, page sizes and driver/session selections.
- Add request timeouts, safe error mapping and provider rate-limit handling.
- No authentication in MVP unless needed.
- Avoid persistent storage of personal data.
- Add Content Security Policy and standard security headers before production.
- Monitor build size, route latency, provider failures and cache hit ratio.
- Check current Vercel/Cloudflare free-plan limits before launch; free quotas can change.

## Non-functional targets
- Responsive from 360px mobile through wide desktop.
- Keyboard accessible controls and visible focus.
- Respect prefers-reduced-motion.
- No blocking full-screen animations.
- Initial dashboard shell should render before slower analytics.
- Lazy-load heavy chart modules.
- Use server-side caching for historical API responses.
- Empty, loading, partial-data, error and rate-limited states must all be designed.
