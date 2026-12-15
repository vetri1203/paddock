# PADDOCK — Known Limitations

This register lists limitations known at the current implementation state. The MVP is built and working, but it is not feature-complete. Entries are honest constraints that must be shown to users or accepted by the team.

## 0. Current implementation limitations

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-IMP-001 | Telemetry comparison uses a derived track shape, estimated-distance sections and detected corners, not official corners or video | Corner labels and section ownership are approximate | Labelled in the UI; no broadcast media is used |
| LIM-IMP-002 | Strategy has no undercut classification or interval-based comparison | F1-025 is partial | UI states the boundary; no causal claim |
| LIM-IMP-003 | Driver comparison uses race finishing positions and qualifying phase times; no season-wide pace score is calculated | Comparison is partial | Labelled explicitly; no composite skill score |
| LIM-IMP-004 | No Playwright E2E suite | Regression coverage is unit-level | Add in F1-005/F1-035 |
| LIM-IMP-005 | Lighthouse a11y passes; no screen-reader or physical-device test | Unknown assistive-technology gaps | Manual audit required |
| LIM-IMP-006 | No deployment performed | Production behaviour unverified | F1-038 |
| LIM-IMP-007 | No CSP; only baseline security headers | Hardening incomplete | F1-037 |
| LIM-IMP-008 | In-process rate spacing is approximate across serverless instances | Burst risk under concurrency | Cache aggressively; revisit with F1-010/F1-038 |
| LIM-IMP-009 | Default season is 2026; provider data can change after publication | Cached values may age | 1-hour Jolpica TTL; manual refresh by reload |
| LIM-IMP-010 | Workspace is not a Git repository | No change history or rollback | Initialise Git before further collaborative work |
| LIM-IMP-011 | `npm audit` reports Next's bundled PostCSS advisories; fix requires a Next 16 major upgrade | Build-tool exposure, not a runtime data path | Track the Next 16 migration; do not force-upgrade without a regression pass |
| LIM-IMP-012 | ERS/boost, battery, fuel and setup are not published by OpenF1 or FastF1 | Cannot show real energy deployment | Explicit unavailable panel; never estimated from throttle/speed |
| LIM-IMP-015 | Race replay dominance is calculated per loaded lap, not aggregated across the full range | The map updates lap by lap | Labelled “current lap”; next lap is prefetched |
| LIM-IMP-018 | Dominance with 3–6 drivers compares each section against the fastest selected driver, not every pairwise duel | The map shows one winner per section | Legend and stats name the section winner; no pairwise matrix |
| LIM-IMP-016 | The pit-stop loader is decorative and does not measure progress | Users cannot infer completion percentage | Static explanatory copy says so |
| LIM-IMP-017 | The lap trace uses a one-shot draw-in transition, not a physical simulation | The axis reveals data over ~1.25 s | Runs once on load/data change; reduced motion shows the full trace instantly |
| LIM-IMP-013 | Corner numbers are algorithmic detections, not official FIA corner metadata | Labels may not match broadcast corner numbers | Labelled “detected corners”; numbered by distance |
| LIM-IMP-014 | DRS can be null for an entire session (observed in a 2026 sample) | DRS comparison may be unavailable | Per-channel missing state; no substitution |

Re-verify provider items before launch. Dates indicate when they were observed.

---

## 1. Data availability

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-DATA-001 | OpenF1 historical data starts in **2023** | No telemetry, stints, compounds, weather or race control for earlier seasons | Use Jolpica results; hide unsupported modules with an explanation |
| LIM-DATA-002 | No free live timing (OpenF1 real-time is paid) | No in-race live view | Position as historical/session intelligence; do not advertise live |
| LIM-DATA-003 | OpenF1 session coverage is uneven | Some sessions lack intervals, grids, telemetry, race control or results | Per-domain coverage indicators; explicit empty states |
| LIM-DATA-004 | OpenF1 `stop_duration` is often `null` | Cannot always show stationary pit time | Show lane/pit duration with the correct label; never relabel silently |
| LIM-DATA-005 | Jolpica pit `duration` includes pit entry, exit and red-flag time | It is not a broadcast "stop time" | Store as `provider_composite`; never compare with OpenF1 stop time |
| LIM-DATA-006 | Jolpica has no tyre compound or stint data | Pre-2023 strategy analysis is limited | Show pit stops and laps; mark compound analysis unavailable |
| LIM-DATA-007 | OpenF1 overtakes may be incomplete and include pit/penalty position changes | Overtake counts are not pure on-track passes | Label as provider-reported; do not over-interpret |
| LIM-DATA-008 | OpenF1 `location` coordinate units and orientation are unverified | Cannot safely draw or measure car paths | Keep location out of MVP until verified |
| LIM-DATA-009 | No verified circuit geometry source | Circuits module cannot show real outlines | Show profiles/history; label geometry unavailable |
| LIM-DATA-010 | Jolpica merges retirements and accidents from 2025 | Cannot distinguish causes | Display provider status text; do not infer cause |
| LIM-DATA-011 | Driver identity differs across providers | OpenF1 uses season-scoped numbers | Explicit mapping; exclude ambiguous records from cross-season analysis |
| LIM-DATA-012 | Some provider fields change without notice | Schema drift can break normalisation | Zod at the boundary, contract tests, visible error state |
| LIM-DATA-013 | Pagination is capped | Large result sets may be truncated | Report truncation; never present partial totals as complete |
| LIM-DATA-014 | Data can be corrected after publication | Cached values may be stale | TTLs; freshness display; manual refresh |
| LIM-DATA-015 | Sprint, qualifying and practice coverage varies by season | Some modules are empty for valid selections | Coverage checks; no inferred sessions |

## 2. Analytics limitations

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-AN-001 | Median race pace includes fuel, tyre and track effects | Not "true pace" | Label as observed clean-lap median with limitations |
| LIM-AN-002 | No fuel-load correction | Pace comparisons across stint phases are biased | Do not claim fuel-corrected pace |
| LIM-AN-003 | Tyre degradation slope is a pace trend, not pure tyre wear | Fuel, track evolution and traffic confound it | Report slope with R², sample size and caveats |
| LIM-AN-004 | Small samples make consistency and pace unstable | Comparisons can mislead | Minimum sample thresholds; show sample size |
| LIM-AN-005 | No statistical significance testing in v1 | Differences may be noise | Do not use "significant" language |
| LIM-AN-006 | Cross-era comparisons are not normalised for point systems or cars | Raw totals are misleading | Limit comparisons; label era |
| LIM-AN-007 | Undercut classification is observational, not causal | Outcome may be due to pace, traffic or pit crew | State the classification rule and limits |
| LIM-AN-008 | Pit-cycle position change is affected by rivals | Not attributable to one stop | Label as derived context |
| LIM-AN-009 | Qualifying head-to-head excludes sessions with missing laps | Counts can be small | Report `n`; do not extrapolate |
| LIM-AN-010 | Team radio and broadcast content are out of scope | No audio/visual context | Do not include copyrighted media |

## 3. Simulation limitations

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-SIM-001 | Model v1 is one-car, one linear tyre-age effect | Not a race simulation | Label as scenario calculator |
| LIM-SIM-002 | Fuel, traffic, weather, safety cars and driver behaviour are excluded | Results are not real outcomes | Show exclusions in the UI |
| LIM-SIM-003 | Baseline is usually a median observed lap, not a zero-age theoretical lap | Absolute totals are biased | Deltas are primary; baseline caveat shown |
| LIM-SIM-004 | No uncertainty intervals | Cannot express probability | No probability language; optional sensitivity only |
| LIM-SIM-005 | Compound choice is metadata only in v1 | Soft/medium/hard do not change the model | State this explicitly |
| LIM-SIM-006 | Historical validation is limited to selected races | Model may not generalise | Report errors; do not tune to fit |
| LIM-SIM-007 | Safety-car modelling is optional and not approved | Out of MVP | `F1-030A` requires separate approval |

## 4. Product and design limitations

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-UX-001 | The HTML prototype is not production code | Inline styles, demo values and simplified JS must not be shipped | Rebuild in Next.js with real contracts |
| LIM-UX-002 | The prototype's circuit path is stylised, not real geometry | Could mislead users | Do not reuse it as a real circuit |
| LIM-UX-003 | The prototype has not been screen-reader tested | Accessibility is not certified | Treat `F1-035` as mandatory |
| LIM-UX-004 | No user accounts or saved workspaces | Selections and scenarios are not persisted server-side | URL state only in MVP |
| LIM-UX-005 | No mobile native app | Web only | Responsive web is the product |
| LIM-UX-006 | Only English is supported | No localisation | Out of scope for MVP |
| LIM-UX-007 | Reports are limited to CSV/print in MVP | No guaranteed PDF pipeline | PDF only if runtime limits allow |

## 5. Hosting and operations

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-OPS-001 | Free-tier limits can change | Builds, bandwidth or function duration may be constrained | Re-verify before launch; document current limits |
| LIM-OPS-002 | Serverless caching is per instance | Cache hit ratio may be lower than a persistent cache | Measure; do not add infrastructure without evidence |
| LIM-OPS-003 | Provider rate limits bind the whole deployment | Fan-out can trigger 429s | Bounded concurrency, deduplication, caching |
| LIM-OPS-004 | No paid monitoring | Limited production observability | Structured logs and error boundaries |
| LIM-OPS-005 | No database | No persistence, no cross-instance cache | Accept for MVP |
| LIM-OPS-006 | Cold starts affect first-request latency | Slower first load after idle | Keep routes lean; measure before optimising |

## 6. Security and legal

| ID | Limitation | Impact | Handling |
|---|---|---|---|
| LIM-LEG-001 | Jolpica free tier is **non-commercial** (CC BY-NC-SA 4.0) | Monetisation is blocked without a licence | Keep MVP non-commercial; resolve before any paid tier |
| LIM-LEG-002 | OpenF1 redistribution/commercial terms unverified | Commercial use may be restricted | Verify repository licence before launch |
| LIM-LEG-003 | Formula 1 trademarks belong to Formula One Licensing B.V. | Brand use must remain nominative and non-official | Keep the independence disclaimer visible |
| LIM-LEG-004 | No trademark or domain clearance performed for PADDOCK | Name availability is not guaranteed | Legal review before public launch |
| LIM-LEG-005 | Circuit geometry sources may be licensed | Cannot embed arbitrary track maps | Use only verified, licensed geometry |
| LIM-LEG-006 | Team radio/broadcast media are copyrighted | Cannot include without rights | Out of scope |
| LIM-SEC-001 | No authentication | All data is public | Do not add personal data features without auth design |
| LIM-SEC-002 | No CSP/security headers configured yet | Production hardening pending | `F1-037` |

## 7. Unverified items requiring re-check

1. OpenF1 `location` units and coordinate orientation.
2. Earliest seasons for Jolpica qualifying and sprint results.
3. OpenF1 licensing for redistribution and commercial use.
4. OpenF1 coverage completeness for the 2026 season at implementation time.
5. Vercel free-tier limits at launch time.
6. Whether a free, licensed circuit-geometry source exists.
7. Rate-limit header behaviour on OpenF1 (only the 429 message was observed).
8. Jolpica's future limit changes as token access is introduced.

## 8. What is *not* a limitation

These are deliberate product decisions, not defects:

- No live timing on the free tier.
- No fabricated telemetry.
- No "driver rating".
- No race predictions.
- No database in MVP.
- No circuit geometry without a verified source.
- No APEXON branding.

## 9. Reporting a new limitation

Add an entry when a task discovers a constraint that affects future work. Use the next free ID in the relevant category, link the task that discovered it, and update the user-facing copy if the limitation is visible.
