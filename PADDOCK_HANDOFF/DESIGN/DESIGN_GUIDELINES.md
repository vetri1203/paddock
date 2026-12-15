# PADDOCK — Design Guidelines

Status: v1.0. Companion to `DESIGN_SYSTEM.md`.
Purpose: give an implementing agent concrete layout, interaction and state decisions so it does not invent a different product.

---

## 1. Navigation model

Primary navigation, in order:

1. Overview
2. Drivers
3. Constructors
4. Race Sessions
5. Telemetry
6. Strategy
7. Simulator
8. Circuits
9. Reports

Rules:

- The sidebar is the primary navigation. The command bar is contextual, not a second nav.
- `UI States & Loaders` is a **design reference**, not a product module. It must not appear in the production primary nav.
- The active item uses a red inset marker plus text weight, not colour alone.
- The mobile drawer closes on selection, `Escape` and overlay click.
- Deep links must work directly; every module is a route.

### 1.1 URL model

```
/?season=2024&round=1
/drivers?season=2024&driver=max_verstappen
/constructors?season=2024&constructor=red_bull
/sessions?season=2024&round=1&session=race
/telemetry?season=2024&round=1&session=quali&driver=max_verstappen&lap=18
/strategy?season=2024&round=1
/simulator?session=2024-01-race&driver=max_verstappen
/circuits?circuit=bahrain
/reports?type=race&season=2024&round=1
```

Use search params for selections. Validate and bound them server-side. Invalid selections produce a recoverable state, not a crash.

## 2. Application shell

```
┌────────────── 232 px ──────────────┬──────────────────────────────────────────────┐
│ PADDOCK mark + wordmark            │  Breadcrumb · season · round · refresh       │ 64 px
│ MOTORSPORT INTELLIGENCE            ├──────────────────────────────────────────────┤
│ Beyond the race. Into the data.    │                                              │
│                                    │  Page heading                                │
│ WORKSPACE                          │  Subtitle                                    │
│  Overview                          │                                              │
│  Drivers                           │  ┌───────────┐ ┌───────────┐ ┌───────────┐   │
│  Constructors                      │  │ Metric    │ │ Metric    │ │ Metric    │   │
│  Race Sessions                     │  └───────────┘ └───────────┘ └───────────┘   │
│  Telemetry                         │                                              │
│  Strategy                          │  ┌──────────────────────┐ ┌───────────────┐  │
│  Simulator                         │  │ Primary analysis     │ │ Context panel │  │
│  Circuits                          │  │                      │ │               │  │
│  Reports                           │  └──────────────────────┘ └───────────────┘  │
│                                    │                                              │
│ Data link · Demo/Connected         │  Max width 1600 px                           │
└────────────────────────────────────┴──────────────────────────────────────────────┘
```

- Content max width 1600 px, centred.
- Page heading is 28 px; eyebrow label above it is 10 px uppercase.
- The command bar contains global context only: season, round, refresh, data status.
- The sidebar footer shows data-link state and the current environment (DEMO / LIVE / DEGRADED).

## 3. Page blueprints

### 3.1 Overview

Order:

1. Page heading + data freshness status.
2. Four metrics: rounds completed, drivers, constructors, telemetry sessions available.
3. Left (2/3): championship momentum or points progression chart.
4. Right (1/3): current/recent race hero + session selector.
5. Lower row: driver standings, recent results, engineering signals.

Empty behaviour: if no season data is loaded, every metric shows a missing state with a "Connect season data" explanation. Never show `0`.

### 3.2 Drivers

1. Heading + driver selector.
2. Profile strip: team, number, nationality, season.
3. Metric row: race pace, best lap, pace delta, consistency.
4. Two-column: lap-time distribution and sector/qualifying performance.
5. Results table with round, circuit, grid, finish, points, status.
6. Comparison mode: two drivers, shared scales, explicit sample size.

Comparison is a mode, not a separate page, unless the implementation needs a route. If routed, keep the same layout and URL state.

### 3.3 Constructors

1. Heading + constructor selector.
2. Metric row: points, podiums, qualifying pace.
3. Points progression chart for two constructors.
4. Driver contribution breakdown (stacked bars or table).
5. Results table.

### 3.4 Race Sessions

1. Heading + provider-coverage status.
2. Four metrics: sessions available, results, laps, telemetry coverage.
3. Session-type filter chips (All, Practice, Qualifying, Sprint, Race).
4. Left: session classification table.
5. Right: weekend schedule with session types and availability.
6. Lower: per-source coverage cards.

The session list must show cancelled sessions as cancelled, not hide them silently.

### 3.5 Telemetry

1. Heading + coverage badge.
2. Selection toolbar: session, driver A, lap A, driver B, lap B, "Load telemetry".
3. Coverage check happens before loading samples.
4. Chart stack, shared x-axis by distance:
   - speed
   - throttle
   - brake
   - gear / RPM
   - DRS (discrete)
5. Legend, source, sample rate, alignment method.
6. Table fallback.

If telemetry is unavailable: show the Empty Garage state with the reason and a route back to session selection. Do not render empty axes as if data were loading.

### 3.6 Strategy

1. Heading + observed/derived legend.
2. Stint timeline (compound by lap) with pit markers.
3. Pit-stop table and comparison.
4. Race pace by lap/stint.
5. Strategy insights, each with evidence and caveats.
6. Safety-car/VSC context band when race-control data exists.

Recorded events and interpretations must be visually separated, e.g. "Observed" and "Derived" sections, not interleaved.

### 3.7 Simulator

Two-column layout on desktop (320 px control panel + result area), stacked on mobile.

Control panel:

- race distance
- pit lap
- pit loss
- degradation assumption
- compound (metadata)
- baseline source
- run button

Result area:

- simulated badge + model version
- total time, pit count, delta
- assumptions card
- warnings
- sensitivity (optional)

### 3.8 Circuits

1. Heading + circuit selector.
2. Profile: country, locality, events, lap record (verified only).
3. Circuit panel: verified geometry if available; otherwise a labelled "geometry unavailable" panel.
4. Historical results and track-specific comparisons.

Do not reuse the stylised prototype path as a real circuit.

### 3.9 Reports

1. Heading + report type.
2. Report configuration.
3. Preview sections: summary, data tables, charts, methodology, limitations.
4. Export CSV (MVP). Print/PDF only if justified.

Every report carries source, scope, generated timestamp and model version where applicable.

## 4. Selection flow

```
Season → Meeting (round) → Session type → Session → Driver/Lap (where needed)
```

Rules:

- Changing season resets meeting and session selections.
- Changing meeting resets session and telemetry selections.
- Invalid combinations are prevented by dependent queries, not by error messages after the fact.
- Preserve as much selection as possible on navigation.
- Show loading per control, not a full-page blocker.
- A session with no data remains selectable but is marked "no data" so users understand why nothing renders.

## 5. Interaction patterns

### 5.1 Loading

- Shell and layout render first.
- Use skeletons that preserve final layout.
- Use one of the PADDOCK cues only for a real pending request.
- Never show a percentage unless a real progress source exists.
- Long loads (> 3 s) show a plain-language status and a cancel/back path.

### 5.2 Empty

An empty state must answer:

1. What is missing?
2. Why might it be missing?
3. What can the user do next?

Example: "No telemetry for this session. OpenF1 does not provide car data for this event. Race results are still available." + button "View race results".

### 5.3 Partial

- Name the missing domains explicitly: "Weather unavailable · Laps available".
- Show available data, not a blank module.
- Add a `PartialCoverageNotice` above the affected panel, not a global modal.

### 5.4 Error

- Preserve selection.
- Say what failed in plain language.
- Offer retry where safe.
- Never show a stack trace, provider URL with credentials, or raw JSON.
- Distinguish "no data" from "provider error".

### 5.5 Rate limited

- Explain that the data provider is throttling requests.
- Show retry timing when available.
- Prefer cached content if present.

### 5.6 Truncated data

If pagination stops at a cap, show "Showing first N records" and do not present totals as complete.

## 6. Charts

### 6.1 Chart frame

Every chart includes:

- title
- unit
- source badge
- session/scope
- sample size where derived
- loading/empty/error/partial state
- table toggle

### 6.2 Interaction

- Hover/focus shows a tooltip with driver, lap, x value, y value, unit.
- Keyboard users can focus the chart and step through points if feasible; otherwise the table is the accessible equivalent.
- Zoom/brush is optional and must have a reset.
- Legend toggles are keyboard accessible.
- No chart animation longer than 400 ms; disable under reduced motion.

### 6.3 Missing data

- Break the line at gaps.
- Use a distinct "missing" marker, not zero.
- Do not connect across a pit stop or a missing sector without disclosure.

## 7. Tables

- Sticky header on long tables.
- Right-align numeric columns; use tabular numerals.
- Provide sortable columns only where sorting is meaningful.
- On mobile, allow horizontal scroll inside the table container; never let the page scroll horizontally.
- Use `<caption>` or a visible title.
- Row hover is optional; focus/selection must be keyboard accessible.
- Status uses text + colour.

## 8. Motion specification

| Interaction | Motion | Duration |
|---|---|---|
| Hover/focus | Colour/border only | 120 ms |
| Nav selection | Background + inset marker | 180 ms |
| Panel reveal | Opacity/translate 4 px | 240 ms |
| Route emphasis | Starting lights, once | ≤ 700 ms |
| Data preparation | Pit-stop loader, looping while pending | 900 ms cycle |
| Completion | Chequered flag, once | 400 ms |
| Chart draw | Optional, minimal | ≤ 400 ms |

No parallax, no auto-playing video, no decorative looping animation outside a real loading state.

## 9. Responsive rules

| Breakpoint | Behaviour |
|---|---|
| ≥ 1280 | Full sidebar, 12-column grid, side-by-side panels |
| 1050–1279 | Sidebar 205 px, metrics 2×2, main panels stack |
| 700–1049 | Sidebar collapses to icon rail or drawer; lower grids 2-up |
| < 700 | Sidebar drawer, single column, compact metrics, tables scroll inside container, command bar simplifies |

Mobile priorities:

- Selection controls first.
- Primary metric row second.
- Charts third.
- Secondary tables last.
- Sticky bottom actions only for flows that need them (e.g. run simulation).

## 10. Accessibility acceptance checklist

For each primary route:

- [ ] One `<h1>`, logical heading order.
- [ ] Landmarks: header, nav, main, footer.
- [ ] Skip link works.
- [ ] All controls keyboard operable.
- [ ] Focus visible and not obscured.
- [ ] `aria-current` on the active nav item.
- [ ] Form controls have labels.
- [ ] Tables have scoped headers and captions.
- [ ] Charts have a text summary and table fallback.
- [ ] Status has text, not colour alone.
- [ ] Contrast verified for actual pairings.
- [ ] Reduced motion respected.
- [ ] 200% zoom usable.
- [ ] Mobile drawer traps focus while open and returns focus on close.

## 11. Prototype use

`design.html` is a **visual and interaction reference**, not code to copy wholesale.

- Copy: tokens, spacing, hierarchy, component shapes, state language.
- Do not copy: inline styles wholesale, placeholder values, stylised circuit geometry, demo-only JavaScript.
- The prototype deliberately shows missing states rather than fake statistics. Preserve that honesty.
- The prototype is not accessible-certified and has not been tested with assistive technology. Production components must be built properly and tested.

## 12. Content rules for states

Use this structure for every non-happy state:

```
[State label]
[What happened]
[What it means for your analysis]
[Next action]
```

Examples:

- **Partial coverage.** Weather data is not available for this session. Strategy analysis uses observed stints and pit stops only. View laps.
- **No telemetry.** This session has no car-data coverage. Race classification is available. Open race results.
- **Provider unavailable.** The historical results provider did not respond. Your selection has been kept. Retry.

Avoid "Oops", "Something went wrong" as the only message, and avoid blaming the user.
