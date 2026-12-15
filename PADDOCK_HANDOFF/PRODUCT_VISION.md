# PADDOCK — Product Vision

**Beyond the race. Into the data.**

---

## 1. The problem

Formula 1 data is abundant and fragmented. Race results live in one place, lap timing in another, telemetry in a third, strategy context is reconstructed by hand, and social media reduces every weekend to a highlight reel. Enthusiasts who want to understand *why* a race unfolded the way it did are left stitching together tabs, screenshots and unverified claims.

Existing options sit at two extremes:

- **Results websites** — accurate but shallow. They answer "who finished where", not "why".
- **Broadcast-style dashboards** — visually loud, statistically thin, frequently using invented or unexplained numbers.

There is a gap for a workspace that treats motorsport data with engineering discipline: sourced, validated, labelled, comparable, and explainable.

## 2. The product

PADDOCK is a **motorsport intelligence platform**: a dark, premium analysis workstation for Formula 1 history, sessions, telemetry, strategy and simulation.

It behaves like race engineering software:

- every number has a unit, a source and a timestamp;
- every derived metric has a stated formula;
- every simulation exposes its assumptions and model version;
- missing coverage is shown as missing, not smoothed over.

PADDOCK is for the person who watches a race and then wants to interrogate it.

## 3. Audience

| Audience | Need | What PADDOCK provides |
|---|---|---|
| Data-literate F1 fans | Depth beyond broadcast | Lap, stint, pit and telemetry analysis with context |
| Fantasy / prediction players | Evidence-based comparison | Pace, consistency, qualifying and strategy metrics |
| Engineering students | Real-world data practice | Transparent methods, units and provenance |
| Analysts and writers | Credible reference | Exportable, sourced reports |
| Strategy enthusiasts | Understand trade-offs | Deterministic scenario comparison |

PADDOCK assumes curiosity and basic numeracy, not a motorsport engineering degree. Explanations accompany complexity.

## 4. Product principles

1. **Evidence before aesthetics.** A chart exists to answer a question. If it cannot, it is removed.
2. **Provenance is part of the product.** Source, session scope, freshness and coverage are visible wherever data is shown.
3. **Distinguish what is known from what is modelled.** Observed, derived, estimated and simulated values are never blended.
4. **Null is information.** Missing data is displayed as missing. Zero is a measurement, not a placeholder.
5. **Deterministic by default.** Same inputs, same output, same version. No hidden randomness.
6. **Density with hierarchy.** Professional tools are information-rich; they are not cluttered. Labels, grouping and spacing carry the load.
7. **Accessible by construction.** Keyboard, contrast, semantics and reduced motion are acceptance criteria.
8. **Free-first, honest about limits.** The MVP must run on free infrastructure and free data. If that constrains the product, the constraint is documented, not hidden.

## 5. What makes PADDOCK different

### 5.1 Engineering honesty
Competing dashboards present a "pace score" with no definition. PADDOCK refuses unexplained composite scores. Metrics are named, scoped and reproducible. When a metric is not supportable by the available data, it is marked unavailable.

### 5.2 A real telemetry studio
Where OpenF1 provides car data, PADDOCK offers speed, throttle, brake, gear, RPM and DRS traces with distance-aligned driver overlays. Where it does not, the product says so and offers the session's available analysis instead of synthetic telemetry.

### 5.3 Strategy separated from interpretation
Recorded events — stint boundaries, compounds, pit laps, observed pit duration — are visually distinct from analytical interpretation — undercut attempts, pit loss, degradation estimates. Users can see which layer they are reading.

### 5.4 Transparent simulation
The simulator is a calculator with a visible model, not an oracle. Inputs, assumptions, equations, model version and observed baseline are shown alongside results. The output is labelled *simulated* and never presented as what would definitely have happened.

### 5.5 A professional surface
PADDOCK looks and behaves like a race engineering workstation: restrained colour, monospaced numerics, consistent units, purposeful motion. The branding is technical and premium, not gaming-adjacent.

## 6. Core use cases

1. **"How did the race actually unfold?"** — open a weekend, read classification, stint timeline, pit sequence and key race-control events.
2. **"Who was genuinely faster?"** — compare two drivers on clean-lap pace, consistency and qualifying head-to-head, with missing sessions excluded and counted.
3. **"Why did the undercut work?"** — inspect pit laps, tyre age, gap evolution and observed outcomes, with assumptions stated.
4. **"What does the telemetry show?"** — overlay two qualifying laps and inspect speed, throttle and brake traces by distance.
5. **"What if they had pitted three laps earlier?"** — compare deterministic scenarios under explicit pit-loss and degradation assumptions.
6. **"Give me the weekend in a report"** — assemble a sourced summary with charts, tables and limitations.

## 7. Scope boundary

### In scope for MVP
- Historical F1 data from Jolpica (results, qualifying, sprint, standings, circuits, laps, pit stops).
- Session detail from OpenF1 for 2023 onwards where available.
- Driver, constructor, session, telemetry, strategy, circuit and report modules.
- Deterministic one-stop strategy simulation with user-visible assumptions.
- Responsive, accessible, server-rendered data views with caching.

### Explicitly out of scope for MVP
- Live timing in production (OpenF1 real-time is a paid feature).
- Accounts, saved workspaces, social features or comments.
- Betting odds, predictions or "guaranteed" race outcomes.
- Video, radio streaming or copyrighted broadcast content.
- Team-internal data, setup data or confidential information.
- Native mobile applications.
- Paid infrastructure, managed databases or billable services.

Future scope is listed in `PRODUCT_REQUIREMENTS.md`; nothing there is approved by default.

## 8. Long-term direction

If the MVP proves useful:

1. **Deeper strategy** — multi-stop optimisation, safety-car scenario modelling with explicit parameters, competitor-aware pit windows.
2. **Better circuit intelligence** — verified geometry, corner-level speed analysis, sector archetypes.
3. **Saved workspaces** — only if users demonstrate a need; this is the point at which a database becomes justified.
4. **Commercial licensing** — requires a data licence review before any paid tier. Jolpica's free tier is non-commercial.
5. **Additional series** — possible only after F1 scope is stable and provider coverage is proven.

Each step requires a new decision record in `HANDOFF/DECISIONS.md`.

## 9. How success is measured

Product success is not "number of charts". Initial measures:

- A user can answer a race question without leaving PADDOCK.
- Every displayed metric can be traced to source fields and a documented formula.
- Zero fabricated values in production paths.
- Core journeys work on mobile, keyboard and screen reader.
- Data failures degrade into clear, recoverable states rather than blank panels.
- The app runs within free-tier limits at expected MVP traffic.

Technical success measures (performance budgets, cache targets) are defined in `PRODUCT_REQUIREMENTS.md`.

## 10. Brand

- **Name:** PADDOCK
- **Category:** Motorsport Intelligence Platform
- **Tagline:** Beyond the race. Into the data.
- **Personality:** technical, premium, analytical, motorsport-inspired, engineering-focused, professional.
- **Voice:** precise, calm, confident. Explain rather than hype. Never use broadcast clichés to disguise missing analysis.

Brand usage rules live in `DESIGN/DESIGN_SYSTEM.md`.
