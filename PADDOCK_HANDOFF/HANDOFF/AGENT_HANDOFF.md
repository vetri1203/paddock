# PADDOCK — Agent Handoff

**Last updated:** 2026-12-11
**Current phase:** MVP vertical slice implemented — hardening and remaining tasks
**Current task:** None
**Next task:** `F1-011` (provider contract tests) or `F1-018` (coverage service)
**Application implemented:** **Yes, partially** (see status below)

---

## 1. Project identity

| Item | Value |
|---|---|
| Product | **PADDOCK** |
| Category | Motorsport Intelligence Platform |
| Tagline | Beyond the race. Into the data. |
| Former working name | APEXON (retired; see `DECISIONS.md` ADR-001) |

All product artifacts use PADDOCK branding. The original APEXON handoff remains untouched at:

`/Users/vetriveljaganathan/Documents/paddock/APEXON_F1_Intelligence_Handoff/`

## 2. Repository facts

- Workspace: `/Users/vetriveljaganathan/Documents/paddock`
- Git repository: **No** (`git status` reports "not a git repository").
- Application: Next.js 15.5 App Router at the workspace root.
- Package manager: npm (lockfile present).
- Node: v20.20.2, npm 10.8.2.
- Handoff: `PADDOCK_HANDOFF/`.
- Build output: `.next/` (ignored).
- No `.env`, secrets or credentials.

## 3. Implemented routes

| Route | Status | Data |
|---|---|---|
| `/` Overview | Working | Jolpica standings, calendar, latest results |
| `/drivers` | Working | Two-driver season comparison, Grand Prix/session filters, qualifying head-to-head |
| `/constructors` | Working | Two-constructor comparison, Grand Prix filter, progression and contribution |
| `/sessions` | Working | Race, qualifying and pit-stop views |
| `/telemetry` | Working | Auto draw-in two-driver trace transition, synchronized lap replay, detected corners, segment table |
| `/telemetry/race` | Working | Lap-range race replay for 1–6 drivers, start/finish line, dominance track and stats, next-lap prefetch |
| `/strategy` | Working | OpenF1 stints, pit, laps, weather |
| `/simulator` | Working | Deterministic model v1, client-side |
| `/circuits` | Working | Jolpica circuit metadata and history |
| `/reports` | Working | Race report, CSV export, print layout |
| `/api/export` | Working | CSV response, formula-injection guarded |
| `/api/replay` | Working | Validated per-lap replay payload, cached |

## 4. Implemented architecture

```
src/app        routes and page composition
src/components shell, UI primitives, ECharts client component
src/providers  Jolpica + OpenF1 HTTP adapters with Zod transforms
src/domain     canonical TypeScript types
src/services   season, race, driver and constructor composition
src/analytics  pure descriptive metrics
src/simulation deterministic model v1 + hashing
src/lib        HTTP, params, formatting
```

- Provider access is server-side only.
- All external payloads are parsed with Zod.
- Next.js `fetch` caching is used (historical responses, 1 hour; OpenF1 24 hours).
- In-process spacing enforces Jolpica 280 ms and OpenF1 360 ms between calls.
- Missing values are preserved as `null`; no zero substitution.
- No database, auth or paid service.

## 5. Validation performed

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass |
| Lint | `npm run lint` | Pass, no warnings |
| Unit tests | `npm test` | 22 passed / 0 failed |
| Production build | `npm run build` | Pass |
| Runtime routes | Browser smoke test | All 9 routes render with live data |
| Production smoke | `npm start` + curl | 10/10 routes and CSV endpoint returned 200 |
| Overview a11y | Lighthouse | Accessibility 1.00, Best Practices 1.00, SEO 1.00 |
| Telemetry a11y | Lighthouse | Accessibility 1.00 |
| Strategy a11y | Lighthouse | Accessibility 1.00 |
| Simulator a11y | Lighthouse | Accessibility 1.00 |
| Console errors | Browser | None on tested routes after ECharts fix |
| Two-driver telemetry | Browser | 2 drivers, 1.25 s draw-in trace transition, 15 detected corners, 10 segment rows |
| Race replay | Browser | 3 drivers, lap range 1–58, start line, dominance track and stats, next-lap prefetch |
| Loading UX | Browser | Route-level pit-stop loader with a racing-tyre asset and navigation overlay on slow transitions |
| Driver filters | Browser | Grand Prix + race/qualifying filters preserve both drivers |
| Constructor filters | Browser | Grand Prix + second-constructor comparison |
| Two-driver analytics | Browser | Both drivers in progression, distribution, head-to-head and filters |
| Horizontal overflow | 1000 px viewport | None on tested routes |
| CSV export | `GET /api/export?season=2025&round=24` | 200, 20 data rows |
| Telemetry | OpenF1 lap sample | 339 plotted samples, 315 km/h max |
| Dependency audit | `npm audit --omit=dev` | 2 advisories remain in Next's bundled PostCSS; fix requires Next 16 |

Not run: Playwright E2E, screen-reader pass, physical mobile devices, deployment smoke test.

## 6. Known deviations from the handoff

1. **TanStack Query and Zustand were not added.** All data is fetched in Server Components and selections live in URL search params. There is no client cache or global store requirement in the current slice. Adding them now would be unused dependencies.
2. **shadcn/ui CLI was not used.** UI primitives are hand-built with the same Tailwind token system and component conventions (`src/components/ui.tsx`).
3. **No Playwright yet.** Vitest is installed and used. E2E remains F1-005/F1-035 work.
4. **Circuit geometry intentionally absent.** No verified free source; the UI states this.
5. **Telemetry comparison uses estimated distance, a derived track shape and detected corners.** Official FIA corner numbering, ERS/boost and broadcast video are not available.
6. **Strategy insights are limited.** Undercut classification needs validated interval/position data; the UI states the boundary.
7. **Default season is 2026**, the latest completed season at build time.

These deviations are recorded in `DECISIONS.md` (ADR-016 onward) and must not be silently reversed.

## 7. Task status summary

- **DONE:** F1-000, F1-000A, F1-001–F1-004, F1-006, F1-007, F1-009, F1-012–F1-017, F1-019–F1-024, F1-026–F1-031, F1-033, F1-034.
- **REVIEW:** F1-005, F1-008, F1-010, F1-018, F1-025, F1-032, F1-035–F1-037.
- **NOT STARTED:** F1-011, F1-030A, F1-038.

See `TASKS/AGENT_TASKS.md` for the authoritative status.

## 8. Remaining high-value work

1. `F1-011` — provider contract tests with sanitised fixtures.
2. `F1-018` — central per-session coverage service and UI.
3. `F1-018` — central per-session coverage service and UI.
4. `F1-015` — qualify-based pace comparison (requires per-round qualifying fetches).
5. `F1-035` — keyboard and screen-reader audit beyond Lighthouse.
6. `F1-038` — deployment to Vercel free tier, then smoke test.

## 9. Data constraints that must not be broken

- Jolpica free tier is **non-commercial** (CC BY-NC-SA 4.0).
- OpenF1 historical data starts in **2023**; real-time is paid.
- OpenF1 enforces 3 requests/second; the adapter spaces calls.
- An OpenF1 empty result can be HTTP 404; it is mapped to empty data.
- Jolpica pit duration is a provider composite, not stationary time.
- Missing telemetry is shown as unavailable; it is never synthesised.
- No circuit geometry is drawn from stylised or inferred paths.

## 10. Next exact action

Run `F1-011`: add sanitised fixture-based contract tests for the Jolpica and OpenF1 adapters, covering success, 404/no-data, 429, malformed payload, and pagination. Plan first; wait for approval if the workflow requires it.
