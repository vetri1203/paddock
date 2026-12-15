# PADDOCK — Product Requirements

Version: 1.0 (handoff baseline)
Status: Implemented in part by the MVP vertical slice. Task status is authoritative in `TASKS/AGENT_TASKS.md`; unimplemented requirements remain approved scope only when a task exists.

---

## 1. Reading this document

- **MUST** — required for MVP acceptance.
- **SHOULD** — required unless a documented technical blocker exists.
- **MAY** — optional, only after MVP.
- Requirement IDs are stable and referenced by tasks in `TASKS/AGENT_TASKS.md`.
- Data availability is governed by `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`. A requirement cannot be met by inventing data.

## 2. Global functional requirements

| ID | Requirement | Priority |
|---|---|---|
| GR-001 | Every data view MUST show its provider source and the session/season scope. | MUST |
| GR-002 | Every numeric value MUST display a unit, or be explicitly unitless. | MUST |
| GR-003 | Data freshness or cache timestamp MUST be available wherever live-ish data is shown. | MUST |
| GR-004 | Missing values MUST render as an explicit missing state, never as `0`, `—` with no explanation, or a fabricated value. | MUST |
| GR-005 | Observed, derived, estimated and simulated values MUST be visually distinguishable and labelled. | MUST |
| GR-006 | Users MUST be able to select season, meeting and session where the module requires it. | MUST |
| GR-007 | Selection state MUST survive navigation within the session (URL or shared store). | MUST |
| GR-008 | Partial coverage MUST be reported per data domain (results, laps, telemetry, weather), not as a single global flag. | MUST |
| GR-009 | Errors MUST preserve the user's selection and offer a safe retry. | MUST |
| GR-010 | The UI MUST NOT call external providers directly. | MUST |
| GR-011 | Any computed metric MUST link to its definition in the analytics specification. | SHOULD |
| GR-012 | A data view MUST be usable at 360 px width without horizontal page scrolling. | MUST |

## 3. Module requirements

### 3.1 Overview (`FR-OV`)

| ID | Requirement | Priority |
|---|---|---|
| FR-OV-001 | Show the current or most recent completed race with round, circuit, date and status. | MUST |
| FR-OV-002 | Show driver and constructor championship standings for the selected season. | MUST |
| FR-OV-003 | Show the season calendar with completed/upcoming state. | MUST |
| FR-OV-004 | Show recent race results for the last completed round. | MUST |
| FR-OV-005 | Show data availability and freshness for each contributing source. | MUST |
| FR-OV-006 | Show season-level highlights computed only from documented metrics. | SHOULD |
| FR-OV-007 | Show an upcoming-race panel when the calendar contains a future round. | SHOULD |

### 3.2 Drivers (`FR-DR`)

| ID | Requirement | Priority |
|---|---|---|
| FR-DR-001 | List drivers for a selected season with team, number and code. | MUST |
| FR-DR-002 | Provide a driver profile with career totals from available history. | MUST |
| FR-DR-003 | Show season results, points progression and finishing-position distribution. | MUST |
| FR-DR-004 | Show qualifying participation and best qualifying result per round. | MUST |
| FR-DR-005 | Support comparison of two drivers on pace, consistency and qualifying head-to-head. | MUST |
| FR-DR-006 | Show teammate comparison only where both drivers share a session and constructor. | MUST |
| FR-DR-007 | Exclude and count sessions missing required data instead of treating them as zero. | MUST |
| FR-DR-008 | Show race-by-race results with status (finished, retired, DSQ, DNS). | MUST |

### 3.3 Constructors (`FR-CO`)

| ID | Requirement | Priority |
|---|---|---|
| FR-CO-001 | List constructors for a selected season. | MUST |
| FR-CO-002 | Show constructor standings, points progression and race results. | MUST |
| FR-CO-003 | Show each driver's points contribution to the constructor total. | MUST |
| FR-CO-004 | Show qualifying comparison between teammates and across constructors. | SHOULD |
| FR-CO-005 | Support comparison of two constructors over a season. | MUST |

### 3.4 Race Sessions (`FR-RS`)

| ID | Requirement | Priority |
|---|---|---|
| FR-RS-001 | Allow selection of season, Grand Prix and session type. | MUST |
| FR-RS-002 | Display session metadata: name, type, start/end, circuit, status. | MUST |
| FR-RS-003 | Display classification for race, qualifying, sprint and supported practice sessions. | MUST |
| FR-RS-004 | Show availability of each session before requesting heavy data. | MUST |
| FR-RS-005 | Show lap-by-lap context where lap data exists. | SHOULD |
| FR-RS-006 | Show pit-stop events for the session where available. | SHOULD |
| FR-RS-007 | Do not present a session as available when the provider returns no records. | MUST |

### 3.5 Telemetry (`FR-TL`)

| ID | Requirement | Priority |
|---|---|---|
| FR-TL-001 | Check and display telemetry coverage for the selected session before loading samples. | MUST |
| FR-TL-002 | Plot speed against distance or time from validated `car_data` samples. | MUST |
| FR-TL-003 | Plot throttle and brake with source semantics documented. | MUST |
| FR-TL-004 | Show gear, RPM and DRS only when those channels exist. | MUST |
| FR-TL-005 | Support distance-aligned overlay of two laps/drivers. | MUST |
| FR-TL-006 | Provide chart inspection with driver, lap, distance/time, value and unit. | MUST |
| FR-TL-007 | Provide a tabular alternative for each chart. | SHOULD |
| FR-TL-008 | Never interpolate, fabricate or extrapolate telemetry to fill gaps silently; any smoothing MUST be disclosed. | MUST |

### 3.6 Strategy (`FR-ST`)

| ID | Requirement | Priority |
|---|---|---|
| FR-ST-001 | Display stint timeline with compound, start/end lap and tyre age where available. | MUST |
| FR-ST-002 | Display pit events with lap and duration fields labelled by their true meaning. | MUST |
| FR-ST-003 | Distinguish stationary time, pit-lane time and provider "duration" fields. | MUST |
| FR-ST-004 | Show race pace progression by lap and stint. | MUST |
| FR-ST-005 | Provide pit-stop comparisons within a session. | SHOULD |
| FR-ST-006 | Show safety-car/VSC/red-flag context when race-control data exists. | SHOULD |
| FR-ST-007 | Label derived strategy interpretations and link their assumptions. | MUST |

### 3.7 Simulator (`FR-SM`)

| ID | Requirement | Priority |
|---|---|---|
| FR-SM-001 | Accept explicit scenario inputs with bounded validation. | MUST |
| FR-SM-002 | Run deterministically: identical inputs and model version produce identical output. | MUST |
| FR-SM-003 | Display inputs, assumptions, model version and data baseline with every result. | MUST |
| FR-SM-004 | Label all outputs as simulated, never as a real outcome or guarantee. | MUST |
| FR-SM-005 | Show the delta between scenarios and explain its sign convention. | MUST |
| FR-SM-006 | Reject or clearly flag scenarios whose baseline data is missing or out of range. | MUST |
| FR-SM-007 | Persist no scenario server-side in MVP. | MUST |

### 3.8 Circuits (`FR-CI`)

| ID | Requirement | Priority |
|---|---|---|
| FR-CI-001 | List circuits with location, country and event history. | MUST |
| FR-CI-002 | Show circuit profile data available from verified providers. | MUST |
| FR-CI-003 | Show verified lap records only, with the session and date that established them. | MUST |
| FR-CI-004 | Show circuit geometry only from a verified geometry source. | MUST |
| FR-CI-005 | If geometry is unavailable, show a clearly labelled non-geometric placeholder — never a stylised path presented as the real circuit. | MUST |
| FR-CI-006 | Show track-specific performance comparisons where session data allows. | SHOULD |

### 3.9 Reports (`FR-RP`)

| ID | Requirement | Priority |
|---|---|---|
| FR-RP-001 | Assemble a race, driver, constructor or strategy report from loaded analysis. | MUST |
| FR-RP-002 | Include source, scope, freshness, methodology and limitations in every report. | MUST |
| FR-RP-003 | Support CSV export of the underlying tabular data. | MUST |
| FR-RP-004 | Support a print-friendly layout. | SHOULD |
| FR-RP-005 | PDF export only if it fits runtime and hosting limits; do not add a paid service for it. | MAY |
| FR-RP-006 | Never include demo/placeholder values in an exported report. | MUST |

## 4. Non-functional requirements

### 4.1 Performance

| ID | Requirement |
|---|---|
| NFR-P-001 | Initial HTML and shell SHOULD render before slow analytical data resolves. |
| NFR-P-002 | Heavy chart code MUST be loaded on demand, not in the initial bundle. |
| NFR-P-003 | Largest Contentful Paint target: ≤ 2.5 s on a mid-tier mobile connection for primary routes (measure, do not assume). |
| NFR-P-004 | Interaction to Next Paint target: ≤ 200 ms for navigation and filter changes where data is cached. |
| NFR-P-005 | Client JavaScript budget for the shell SHOULD stay under 200 KB gzipped, excluding lazily loaded charts. |

### 4.2 Reliability and caching

| ID | Requirement |
|---|---|
| NFR-R-001 | Historical provider responses MUST be cached server-side with explicit TTLs. |
| NFR-R-002 | Concurrent identical requests MUST be deduplicated. |
| NFR-R-003 | Provider calls MUST use bounded concurrency and timeouts. |
| NFR-R-004 | Retries MUST be limited and use exponential backoff with jitter; 429 MUST honour `Retry-After`. |
| NFR-R-005 | The app MUST degrade gracefully when a provider is unavailable; cached or partial data is preferred over a blank page. |
| NFR-R-006 | Rate limiting MUST be enforced per provider, not per component. |

### 4.3 Security

| ID | Requirement |
|---|---|
| NFR-S-001 | No credentials or secrets in client bundles, logs or documentation. |
| NFR-S-002 | All external input MUST be validated with Zod at the boundary. |
| NFR-S-003 | Query parameter ranges and page sizes MUST be bounded. |
| NFR-S-004 | Raw provider errors and stack traces MUST NOT be shown to users. |
| NFR-S-005 | Standard security headers and a Content Security Policy MUST be configured before production. |
| NFR-S-006 | No authentication or personal data storage in MVP. |

### 4.4 Accessibility

| ID | Requirement |
|---|---|
| NFR-A-001 | Target WCAG 2.2 AA for all primary flows. |
| NFR-A-002 | All interactive elements MUST be keyboard operable with visible focus. |
| NFR-A-003 | Semantic landmarks, headings and table headers MUST be used. |
| NFR-A-004 | Status MUST NOT be communicated by colour alone. |
| NFR-A-005 | `prefers-reduced-motion` MUST disable non-essential animation. |
| NFR-A-006 | Charts MUST have a text summary and a tabular alternative for essential data. |
| NFR-A-007 | Text contrast MUST be verified, not assumed. Red `#E10600` is not approved for small body text on the dark background. |

### 4.5 Compatibility

| ID | Requirement |
|---|---|
| NFR-C-001 | Support current Chrome, Firefox, Safari and Edge. |
| NFR-C-002 | Support 360 px mobile, tablet and wide desktop layouts. |
| NFR-C-003 | Core analytical views MUST not require JavaScript-only navigation to be reachable. |

## 5. Data quality requirements

| ID | Requirement |
|---|---|
| DQ-001 | All provider payloads MUST be validated with Zod before normalisation. |
| DQ-002 | Missing values MUST remain `null` through the entire pipeline. |
| DQ-003 | Every normalised record SHOULD carry provider, fetched-at and coverage metadata where practical. |
| DQ-004 | Units MUST be normalised at the adapter boundary; display formatting happens in the UI. |
| DQ-005 | Duplicate provider records MUST be detected and handled deterministically. |
| DQ-006 | Pagination MUST be followed until complete or an explicit cap is reached; truncation MUST be reported. |
| DQ-007 | Provider-specific semantics (e.g. pit `duration`, brake values, DRS codes) MUST be documented before use. |
| DQ-008 | No metric may be computed from a field whose meaning is unverified. |
| DQ-009 | A "no results" provider response MUST be distinguished from a transport/server failure. |
| DQ-010 | Data freshness MUST be recorded and shown where staleness affects interpretation. |

## 6. MVP acceptance boundary

MVP is complete when a user can:

1. Select a season and completed race.
2. Read the race classification and championship context.
3. Compare two drivers on defined pace, consistency and qualifying metrics.
4. View stint and pit data for that race where available.
5. Open a supported session's telemetry and compare two laps, with coverage clearly stated.
6. Run a deterministic one-stop simulation with visible assumptions.
7. Export a sourced CSV/report.
8. Use all of the above on mobile and with a keyboard.

MVP does not require live timing, accounts, saved state, PDF export or circuit geometry.

## 7. Future requirements (not approved)

- Multi-stop simulation and safety-car scenarios.
- Saved workspaces and comparison presets (requires database).
- Circuit geometry and corner-level analysis (requires verified geometry source).
- Additional series.
- Commercial deployment (requires data licensing review).

## 8. Traceability

- Tasks: `TASKS/AGENT_TASKS.md`
- Metrics: `ARCHITECTURE/ANALYTICS_SPECIFICATION.md`
- Simulation: `ARCHITECTURE/SIMULATION_METHODOLOGY.md`
- Provider capability: `ARCHITECTURE/DATA_PROVIDER_RESEARCH.md`
- Known gaps: `HANDOFF/KNOWN_LIMITATIONS.md`
