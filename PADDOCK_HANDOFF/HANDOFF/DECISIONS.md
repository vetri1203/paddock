# PADDOCK — Decision Record

Architecture and product decisions. Each entry records context, decision and consequences. New decisions append; do not rewrite history.

Format inspired by ADR. Status values: `Accepted`, `Superseded`, `Proposed`.

---

## ADR-001 — Rename the product from APEXON to PADDOCK

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** An existing handoff used the working name APEXON. The product direction is retained, but the public identity must be PADDOCK.

**Decision:** Replace all product-brand references with PADDOCK. Tagline becomes **Beyond the race. Into the data.** Category becomes **Motorsport Intelligence Platform**. Logo, assets, prototype title, footer, documentation and prompts are updated. Unrelated third-party references (Jolpica, OpenF1, FastF1, Formula 1/FIA disclaimers) are preserved.

**Consequences:** No APEXON branding remains in `PADDOCK_HANDOFF`. The original APEXON folder is retained unchanged as a reference. Historical mentions of the former name are limited to this decision record, the archive path in `AGENT_HANDOFF.md`, and explicit prohibition text; they are not branding. Do not reintroduce alternative names such as Pitbox, Lapbox or Gridbox.

---

## ADR-002 — Adopt the PADDOCK task numbering

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The earlier backlog used 38 tasks with slightly different names and ordering from the agreed PADDOCK baseline (notably `Race Control Center` vs `Race overview`, and different telemetry/strategy splits).

**Decision:** Adopt the agreed sequence `F1-000`, `F1-000A`, `F1-001`–`F1-038`, with `F1-030A` added. Existing task intent is preserved; no dependency is silently dropped.

**Consequences:** Old task IDs must not be used in new work. Mapping is documented in this record and in the backlog note. Agents must read `AGENT_TASKS.md`, not old APEXON task references.

---

## ADR-003 — Keep the safety-car scenario as optional `F1-030A`

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The earlier backlog contained a safety-car scenario task that is not in the required baseline sequence. Removing it would lose intended scope; inventing a different top-level number would break the agreed sequence.

**Decision:** Add `F1-030A`, dependent on `F1-030`, explicitly optional and not required for MVP. It must not be started without approval.

**Consequences:** The backlog has 41 entries. Safety-car work cannot delay the core simulation model.

---

## ADR-004 — No database or authentication in MVP

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The MVP analyses public historical data. Accounts, saved workspaces and persistent scenarios are not required to validate the product.

**Decision:** No database, no auth, no server-side scenario persistence. State lives in URLs and client memory.

**Consequences:** Scenarios are shareable only via URL encoding in the first release. A database becomes justified only when saved workspaces are an approved requirement.

---

## ADR-005 — Jolpica for history, OpenF1 for session detail

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** No single free provider covers both historical results and telemetry.

**Decision:** Jolpica is the primary historical source. OpenF1 supplies session-level data from 2023 onwards. FastF1 is offline research only.

**Consequences:** Cross-provider identity mapping is required. Telemetry and compounds are limited to 2023+. Pre-2023 strategy analysis is pit-stop and lap based. Neither provider is a complete replacement for the other.

**Evidence:** `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`.

---

## ADR-006 — Treat the Jolpica non-commercial licence as a product constraint

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Jolpica's free tier is licensed CC BY-NC-SA 4.0 and explicitly excludes commercial use without a separate licence.

**Decision:** PADDOCK MVP is positioned as a non-commercial project. Any monetisation plan must first resolve data licensing. Do not build a paid feature that depends on the free Jolpica tier.

**Consequences:** Commercial launch is blocked until licensing is resolved. This is recorded in `KNOWN_LIMITATIONS.md`.

---

## ADR-007 — All provider access is server-side

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Provider payloads must be validated and normalised, and the UI must not depend on external shapes. Jolpica also requires a custom User-Agent.

**Decision:** Providers are called only from server-side adapters. The browser talks to internal typed services or route handlers.

**Consequences:** No client-side API keys or provider URLs. All caching, rate limiting and error mapping live in one layer. Route handlers are added only when incremental client fetching is necessary.

---

## ADR-008 — Null is not zero; no fabricated values

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Sports dashboards frequently convert missing values to zero or fill charts with invented data, producing false conclusions.

**Decision:** Missing values remain `null` end to end. Demo data is isolated and labelled. Observed, derived, estimated and simulated values are distinct types and UI treatments.

**Consequences:** Every module needs explicit missing/partial states. Charts must show gaps. Tests must assert null preservation. A visually fuller dashboard is not a reason to relax this.

---

## ADR-009 — The HTML prototype is a design reference, not production code

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** `DESIGN/design.html` is a self-contained interactive reference with inline CSS/JS and placeholder structure.

**Decision:** Reuse its visual language, tokens and state concepts. Do not port it wholesale or treat its inline styles and demo values as production implementation. Do not describe it as production-ready.

**Consequences:** Production components are built with Next.js, Tailwind and real data contracts. The prototype remains a fast way to review layout and tone.

---

## ADR-010 — Limit the dependency set

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Small agents tend to add libraries for solved problems, increasing bundle size and inconsistency.

**Decision:** The approved stack is Next.js, React, TypeScript, Tailwind, shadcn/ui, ECharts, TanStack Query, Zustand, Zod, Vitest and Playwright. Additions require a written justification and a decision record.

**Consequences:** No second chart, validation, state or UI library. Prefer platform features. Review bundle impact before adding anything.

---

## ADR-011 — Position the MVP as historical, not live

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** OpenF1 real-time data requires a paid subscription. Free access covers historical data from 2023.

**Decision:** The MVP promises completed-session and historical intelligence. It does not promise live timing.

**Consequences:** No live-timing UI, countdown or "live" badge. If live data is added later, it requires a paid plan and a new decision.

---

## ADR-012 — Do not invent circuit geometry

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Neither Jolpica nor OpenF1 provides verified circuit outline geometry. Telemetry traces and location samples are not substitutes.

**Decision:** The Circuits module ships profiles, history and verified records. Geometry is shown only from a verified, licensed source. Otherwise it is explicitly unavailable.

**Consequences:** The stylised path in the prototype must never be used as a real circuit. Circuit visualisation is deferred, not faked.

---

## ADR-013 — Simulation deltas are primary; absolute totals are secondary

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** A median observed lap used as a model baseline is not a zero-age, zero-fuel theoretical lap. Absolute modelled race time therefore carries systematic error.

**Decision:** Present scenario deltas as the primary result. Show absolute totals only with the baseline caveat. Do not tune the model to match one historical race.

**Consequences:** The simulator is framed as a comparison tool. Uncertainty is not claimed beyond deterministic sensitivity.

---

## ADR-014 — Telemetry is conditional, never synthesized

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** OpenF1 telemetry coverage varies by session and channel. Users may expect telemetry for every race.

**Decision:** Check coverage before fetching. Render only available channels. If telemetry is absent, show an explicit empty state and offer the session's other analysis. Never interpolate or fabricate missing channels without disclosure.

**Consequences:** The Telemetry module can be empty for valid sessions. Coverage indicators are a prerequisite (`F1-018`), not a polish item.

---

## ADR-015 — Use URL state for selections

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** Season/session/driver selections must be shareable and survive reloads. A global store would duplicate server state.

**Decision:** Prefer URL search params for selection. Use TanStack Query for server state. Use Zustand only for ephemeral cross-module client state.

**Consequences:** Deep links are testable. Invalid parameters must produce recoverable states. Zustand is not a default choice.

---

## Superseded decisions

None.


---

## ADR-016 — Use Server Components and URL state; omit TanStack Query and Zustand

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The implemented MVP fetches historical data on the server and keeps selections in search params. There is no cross-route client cache or global store requirement yet.

**Decision:** Do not add TanStack Query or Zustand until a concrete client-state requirement exists. Use Next.js Server Components, server-side `fetch` caching and URL search params.

**Consequences:** The dependency set is smaller and the browser never calls providers. If incremental client fetching (for example telemetry zoom) is added, TanStack Query can be introduced with a new decision record.

---

## ADR-017 — Use hand-built shadcn-style primitives

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The shadcn/ui CLI is interactive and adds generated files that are not required for the MVP. The design system needs a small set of consistent components.

**Decision:** Build `Panel`, `StatCard`, `Badge`, `PickerBar`, `EmptyState`, `ErrorPanel` and related primitives in `src/components/ui.tsx` using the approved tokens and shadcn-style composition.

**Consequences:** No component-library dependency beyond Tailwind. Visual consistency is maintained by the token layer. Do not mix in another UI kit.

---

## ADR-018 — Align telemetry by elapsed time, not distance

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** OpenF1 `car_data` is timestamped. Distance is not provided, and location units are unverified.

**Decision:** Plot speed, throttle, brake and gear against elapsed lap time. Do not synthesise a distance axis in the MVP.

**Consequences:** The chart is honest about its x-axis. A distance axis requires a documented and tested derivation, and would be a new decision.

---

## ADR-019 — Ship a vertical slice across all modules before deepening any one module

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The handoff defines 41 tasks. A working end-to-end product is more useful for validation than a perfect single module.

**Decision:** Implement every route with real sourced data first; record partial tasks as `REVIEW` rather than `DONE`. Deepen telemetry overlay, coverage service and validation in follow-up tasks.

**Consequences:** Several tasks remain `REVIEW`. The task file, not the route list, is authoritative.


---

## ADR-020 — Accept the Next 15 bundled PostCSS advisory for now

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** `npm audit` reports PostCSS advisories inside Next 15's bundled dependency. The only automated fix is a breaking upgrade to Next 16.

**Decision:** Do not force a major framework upgrade at the end of the MVP slice. Record the advisory, keep the runtime dependency set clean, and schedule a Next 16 migration with a full regression pass.

**Consequences:** `F1-037` remains `REVIEW`. The exposure is in build-time CSS processing, not in the application's runtime data path.


---

## ADR-021 — Derive the replay track and distance from telemetry, with disclosure

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The user wants a track replay and corner-by-corner comparison. No verified circuit geometry or distance channel is available. OpenF1 supplies location samples and speed.

**Decision:** Render a relative track outline from OpenF1 location samples, label it as derived and not a surveyed map. Estimate distance by integrating speed over sample timestamps and compare ten equal-distance segments. Do not call them official corners.

**Consequences:** The replay compares lap execution, not an on-track race battle. ERS/boost, battery and setup remain unavailable and are not inferred. Official corner segmentation would require a verified geometry/segment source and a new decision.


---

## ADR-022 — Do not estimate ERS/boost; detect corners from geometry

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The requested comparison includes ERS/boost and official corner segmentation. OpenF1 and FastF1 expose speed, throttle, brake, gear, RPM and DRS, but not ERS deployment, battery state or boost. Neither provides official FIA corner numbers. FastF1 has manually maintained corner metadata, but it is not official and uses a separate coordinate system.

**Decision:** Show ERS/boost as explicitly unavailable and explain the missing source. Detect corners algorithmically from the OpenF1 location trace, number them by distance and label them as detected, not official. Compare both drivers at the same detected corner progress.

**Consequences:** The UI never fabricates energy deployment. Corner labels may differ from broadcast or official numbering. A licensed ERS/corner source can replace the detector later with a new decision record.


---

## ADR-023 — Race replay loads one lap at a time and prefetches the next

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** A full-race range can contain 50–70 laps. Fetching car data and location for every lap and both drivers would require hundreds of provider requests and tens of megabytes.

**Decision:** The Race Replay tab plays the selected lap range sequentially. It loads the current lap through a validated internal API and prefetches the next lap. Dominance is computed for the current lap and shown on the track with a vertical driver legend. Playback speeds are 1×, 1.5×, 2× and 5×.

**Consequences:** Dominance is per lap, not an aggregate over the whole range. The UI states this. Aggregating the full range would require either a persistent cache or a provider that supports bulk telemetry.


---

## ADR-024 — Race Replay supports up to six drivers and per-section dominance

- **Date:** 2026-12-11
- **Status:** Accepted

**Context:** The first Race Replay implementation supported exactly two drivers. Users need to add or remove drivers and compare a larger group.

**Decision:** Race Replay supports 1–6 drivers, selected as clearable chips. The internal replay API accepts a validated list of drivers and lap windows. Dominance colours each equal-distance section by the fastest selected driver; the legend and stats graph show section wins per driver. A start/finish line is drawn from the location trace.

**Consequences:** With more than two drivers, dominance is a "fastest of the selected group" view, not a pairwise matrix. Each lap costs two provider requests per selected driver, so six drivers increases load time; the next lap is still prefetched.
