# PADDOCK — System Architecture

Status: Proposed baseline. Changes require an approved task and a decision record.
Related: `DATA_DICTIONARY.md`, `DATA_PROVIDER_RESEARCH.md`, `../PRODUCT_REQUIREMENTS.md`.

---

## 1. Architecture goals

1. Keep external provider volatility out of the UI.
2. Make data provenance and missingness structurally representable.
3. Allow analytics and simulation to be tested without network access.
4. Run on free infrastructure with no database for MVP.
5. Keep the number of runtime dependencies deliberately small.
6. Make every boundary obvious enough for a small coding model to work safely.

## 2. System context

```
┌──────────────────────────── Browser ────────────────────────────┐
│  React Server Components + Client Components                     │
│  TanStack Query (server state) · Zustand (UI state only)         │
│  Apache ECharts (lazy loaded)                                    │
└───────────────▲─────────────────────────────────────────────────┘
                │ internal typed services / route handlers
┌───────────────┴──────────────── Next.js server ─────────────────┐
│  Query validation (Zod)                                          │
│  Domain services (selectors, analytics, simulation)              │
│  Cache + request coalescing + rate limiter                       │
│  Provider adapters ──► Zod payload schemas ──► normalisers       │
└───────────────▲─────────────────────────────────────────────────┘
                │ HTTPS
┌───────────────┴──────────────── External providers ─────────────┐
│  Jolpica F1 API              OpenF1 API                          │
└──────────────────────────────────────────────────────────────────┘
```

FastF1 is **outside** the runtime boundary. It may be used offline to validate formulas and inspect raw data.

## 3. Layer responsibilities

| Layer | Owns | May import | Must not |
|---|---|---|---|
| `app/` routes | Routing, metadata, page composition, loading/error boundaries | features, components, services | Call providers directly |
| `components/` | Presentational primitives, charts, tables, states | design tokens, pure formatters | Fetch data or know provider shapes |
| `features/<module>/` | Module UI, hooks, module selectors | services, components, domain | Parse provider payloads |
| `services/` | Internal typed use-cases, caching orchestration | adapters, domain, analytics | Render UI |
| `providers/` | HTTP transport, endpoint construction, raw validation | external APIs, Zod schemas | Leak raw types upward |
| `domain/` | Canonical types, enums, units, provenance | nothing external | Depend on React or Next |
| `analytics/` | Pure calculations and selectors | domain | Perform I/O |
| `simulation/` | Pure deterministic model | domain, analytics | Perform I/O or read time/randomness |
| `lib/` | Framework-agnostic utilities (formatting, result types, cache primitives) | nothing domain-specific | Become a dumping ground |

**Rule:** dependencies point inward. `domain` and `analytics` never import from `providers` or `app`.

## 4. Proposed repository structure

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                       # Overview
│   ├── drivers/
│   │   ├── page.tsx
│   │   └── [driverId]/page.tsx
│   ├── constructors/
│   ├── sessions/
│   ├── telemetry/
│   ├── strategy/
│   ├── simulator/
│   ├── circuits/
│   ├── reports/
│   └── api/
│       └── internal/                  # only where a route handler is justified
├── components/
│   ├── ui/                            # shadcn primitives
│   ├── charts/
│   ├── data/                          # MetricCard, CoverageBadge, DataTable
│   └── states/                        # loading, empty, error, partial
├── features/
│   ├── overview/
│   ├── drivers/
│   ├── constructors/
│   ├── sessions/
│   ├── telemetry/
│   ├── strategy/
│   ├── simulator/
│   ├── circuits/
│   └── reports/
├── providers/
│   ├── jolpica/
│   │   ├── client.ts
│   │   ├── endpoints.ts
│   │   ├── schemas.ts
│   │   └── normalise.ts
│   └── openf1/
│       ├── client.ts
│       ├── endpoints.ts
│       ├── schemas.ts
│       └── normalise.ts
├── domain/
│   ├── ids.ts
│   ├── provenance.ts
│   ├── season.ts
│   ├── session.ts
│   ├── driver.ts
│   ├── lap.ts
│   ├── telemetry.ts
│   ├── strategy.ts
│   └── simulation.ts
├── services/
│   ├── seasons.ts
│   ├── sessions.ts
│   ├── standings.ts
│   ├── telemetry.ts
│   ├── strategy.ts
│   └── simulation.ts
├── analytics/
│   ├── clean-laps.ts
│   ├── pace.ts
│   ├── consistency.ts
│   ├── qualifying.ts
│   └── strategy.ts
├── simulation/
│   ├── model.ts
│   ├── inputs.ts
│   └── version.ts
└── lib/
    ├── http/
    │   ├── fetch-json.ts
    │   ├── cache.ts
    │   ├── rate-limit.ts
    │   └── errors.ts
    ├── format.ts
    └── result.ts
```

This is a target, not a requirement to create every file up front. Create files when the assigned task needs them.

## 5. Data flow

### 5.1 Read path

1. Route validates search params with Zod (`season`, `round`, `sessionKey`, `driverId`, bounded page sizes).
2. Service asks the cache for a canonical key.
3. On miss, the provider adapter builds the request, applies timeout, and fetches.
4. Raw JSON is parsed with a Zod schema. **Failure is a typed provider error, not a cast.**
5. The normaliser maps the payload to canonical domain records and attaches provenance.
6. Cache stores the normalised result (not the raw payload) with metadata.
7. Analytics functions derive metrics from domain records.
8. The page or route handler returns a serialisable view model.
9. Components render values, units, source and coverage.

### 5.2 Rules at the boundary

- Never use `as` to force a provider shape.
- Never use `any`. If a payload is genuinely unknown, use `unknown` plus a schema.
- Adapters may expose provider-specific detail types only inside `providers/`.
- The UI receives canonical domain types, not adapter types.
- A missing field stays `null`. `0` is only used when the provider explicitly returned zero.

## 6. Provider adapter contract

```ts
export type ProviderId = "jolpica" | "openf1";

export type ValueKind = "observed" | "derived" | "estimated" | "simulated";

export type Coverage = "complete" | "partial" | "unavailable" | "unknown";

export interface Provenance {
  provider: ProviderId;
  providerRecordId?: string;
  fetchedAt: string;        // ISO 8601 UTC
  sourceTimestamp?: string; // provider event/sample time when present
  coverage: Coverage;
  valueKind: ValueKind;
}

export interface ProviderResult<T> {
  data: T;
  provenance: Omit<Provenance, "valueKind">;
  truncated: boolean;       // pagination cap reached
  cached: boolean;
}
```

```ts
export interface ProviderAdapter {
  readonly id: ProviderId;
  readonly baseUrl: string;
  request<T>(input: {
    path: string;
    query?: Record<string, string | number | undefined>;
    schema: ZodType<T>;
    signal?: AbortSignal;
  }): Promise<ProviderResult<T>>;
}
```

A `404` or an empty record set from a provider that uses 404 for "no results" (OpenF1 does) maps to `coverage: "unavailable"`, not a runtime crash. Transport failures, 5xx and malformed payloads map to typed errors.

## 7. Caching and request control

### 7.1 What is cached

| Data | Suggested TTL | Rationale |
|---|---|---|
| Completed-season calendars/results | 7 days | Immutable once finalised |
| Current-season completed rounds | 15 minutes | Late corrections possible |
| Standings | 10 minutes | Changes only after sessions |
| Session lists | 1 hour | Stable after publication |
| Laps/stints/pit for completed sessions | 24 hours | Immutable in practice |
| Telemetry samples | 24 hours, size-capped | Expensive to fetch; large payloads |
| Weather samples | 24 hours | Historical and immutable |
| Race-control messages | 24 hours | Historical and immutable |

TTLs are starting values. They are configuration, not scattered literals.

### 7.2 Mechanism

- MVP uses Next.js server-side caching (`fetch` cache / `unstable_cache` where appropriate) plus an in-process LRU for derived views.
- Keys are canonical: `provider:resource:normalised-params-hash`.
- Concurrent identical requests are coalesced with an in-flight `Map<key, Promise>`.
- Bounded concurrency per provider (start: Jolpica 2, OpenF1 2). Global limit must stay under each provider's rate limit.
- Telemetry payloads are the largest objects. Cap by sample count and refuse to cache beyond a size budget.
- Do not use a persistent external cache in MVP. If serverless cold starts make caching ineffective, evaluate a managed KV store only with a measured justification.

### 7.3 Rate limits (verified 2026-12-11)

| Provider | Limit | Handling |
|---|---|---|
| Jolpica | 4 req/s burst, 500 req/hour unauthenticated | Honour `Retry-After`; prefer filtered queries over per-round loops |
| OpenF1 | 3 req/s | Serialise telemetry fetches; cache aggressively |

See `DATA_PROVIDER_RESEARCH.md` for source links and uncertainty notes.

## 8. Error taxonomy

| Error | Cause | User behaviour |
|---|---|---|
| `ValidationError` | Payload failed schema | "Data format changed"; log safe context; do not render partial garbage |
| `ProviderUnavailable` | Network, 5xx, timeout | Retry, show cached data if present |
| `RateLimited` | 429 | Wait per `Retry-After`, show a bounded message |
| `NoData` | Valid request, zero records | Empty state, not an error state |
| `CoverageGap` | Field/session not provided | Partial-coverage notice with missing domain named |
| `ScenarioInvalid` | Simulation input outside bounds | Inline field validation |
| `InternalError` | Unexpected | Generic message plus correlation ID; never a stack trace |

Errors are mapped at the service boundary. Components receive a typed union, not provider errors.

## 9. Analytics and simulation placement

- Analytics functions are **pure**: domain records in, metric records out. No fetch, no clock, no randomness.
- Each metric returns values plus `valueKind`, sample size and limitations when relevant.
- Simulation lives in `simulation/` and imports only domain/analytics.
- Simulation must not read `Date.now()` or `Math.random()` internally. Any timestamp is an input.
- Calculations are unit-tested with fixed fixtures. Integration tests use recorded, sanitised provider fixtures.

## 10. State management

| State type | Owner |
|---|---|
| Selected season / round / session / drivers | URL search params first; Zustand only for cross-route ephemeral comparison state |
| Server data and lifecycle | TanStack Query |
| Form/input state | Local component state |
| Simulation scenario | Local component state + URL for shareable scenarios where practical |
| Global theme | CSS, no store |

Rules:
- Prefer URL state. It is shareable, testable and survives reload.
- Do not duplicate server data into Zustand.
- Do not create a global store until two unrelated modules need the same client state.

## 11. Charts

- Apache ECharts, dynamically imported per chart family.
- One chart wrapper owns: title, unit label, source badge, loading, empty, error and table fallback.
- Charts receive already-formatted, unit-explicit series. No chart performs domain calculations.
- Downsample telemetry only with a declared method (e.g. min/max per pixel bucket). Never smooth silently.
- Use team colours when verified and legible; otherwise use the accessible comparison palette. Always pair colour with label or line style.

## 12. API surface

MVP prefers **Server Components calling services directly**. Route handlers are added only when:

- the client must fetch incrementally (e.g. telemetry zoom/pan);
- a third-party response must be proxied to avoid CORS or hide configuration;
- a response is too large to serialise into the initial RSC payload.

Every route handler must:

1. validate input with Zod;
2. apply the same cache and rate limiter as server components;
3. return a typed, bounded response;
4. map errors to safe status codes and messages.

No public API is promised in MVP.

## 13. Security

- Secrets only in server environment variables. Never `NEXT_PUBLIC_`.
- Do not read or print `.env` values. Variable names may be inspected.
- Jolpica requires a custom `User-Agent`; set it server-side with an app name and version.
- Validate and bound all user-controlled filters.
- Apply CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and frame protections before production.
- Sanitise any provider-sourced text rendered as HTML. Prefer rendering as text.
- Do not add third-party analytics that collect personal data in MVP.

## 14. Deployment

- **Target:** Vercel free tier, Next.js App Router.
- **No database, no auth, no paid add-ons.**
- Re-verify current free-tier limits before launch: function duration, bandwidth, build minutes, image optimisation.
- Provider calls must respect serverless execution limits. Split large telemetry requests into bounded queries.
- If serverless caching proves ineffective or limits are exceeded, evaluate Cloudflare Workers or a static-first hybrid **only with measurements**.
- Document any future cost trigger in `HANDOFF/KNOWN_LIMITATIONS.md`.

## 15. Observability

MVP minimum:

- Structured server logs for provider name, endpoint class, status, latency, cache hit/miss and truncation. No payload dumps, no secrets.
- A request correlation ID surfaced to the user on internal errors.
- Client error boundary reporting to console in development; no paid monitoring service required.
- Track cache hit ratio and provider 429 frequency during development.

## 16. Testing strategy

| Level | Scope | Tool |
|---|---|---|
| Unit | Normalisers, formatters, every analytics formula, simulation model | Vitest |
| Contract | Zod schemas against sanitised recorded fixtures | Vitest |
| Integration | Adapter + cache + rate limiter with mocked HTTP | Vitest |
| Component | States, tables, chart wrappers, keyboard behaviour | Vitest + Testing Library (only if approved) |
| E2E | Select season → race → driver comparison → telemetry → simulation | Playwright |
| Accessibility | Keyboard and axe checks on primary routes | Playwright + axe (only if approved) |

Fixtures must be sanitised: no tokens, no personal data, and clearly labelled with source and capture date. Fixtures are test data, never production fallbacks.

## 17. Dependency policy

Approved baseline: Next.js, React, TypeScript, Tailwind, shadcn/ui, ECharts, TanStack Query, Zustand, Zod, Vitest, Playwright.

Any addition requires:

1. a concrete capability gap;
2. bundle/runtime cost assessment;
3. licence compatibility;
4. a decision record.

Do not add a chart library alongside ECharts, a second validation library, a UI kit alongside shadcn, or a state library alongside Zustand/TanStack Query.

## 18. Known architectural risks

| Risk | Consequence | Mitigation |
|---|---|---|
| OpenF1 free tier is historical only | No live timing | Position the product as historical/session intelligence; do not promise live |
| Jolpica licence is non-commercial | Monetisation blocked | Document; revisit before any paid feature |
| Telemetry payload size | Slow routes, memory pressure | Bounded queries, caching, downsampling with disclosure |
| Serverless cache is per-instance | Lower hit ratio | Accept for MVP; measure before adding infrastructure |
| Provider schema drift | Broken normalisation | Zod at boundary + contract tests + visible error state |
| Circuit geometry unavailable | Weak Circuits module | Ship profiles/history only; do not fake geometry |
