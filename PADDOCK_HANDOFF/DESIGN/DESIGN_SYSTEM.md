# PADDOCK — Design System

Status: v1.0 baseline. Implementation must use these tokens rather than ad-hoc values.
Related: `DESIGN_GUIDELINES.md`, `design.html`.

---

## 1. Brand

| Item | Value |
|---|---|
| Name | **PADDOCK** |
| Category | Motorsport Intelligence Platform |
| Tagline | **Beyond the race. Into the data.** |
| Personality | Technical, premium, analytical, motorsport-inspired, engineering-focused, professional |
| Voice | Precise, calm, confident. Explain, do not hype. |
| Reference feel | Race engineering workstation, not a sports blog or gaming dashboard |

The tagline is written in sentence case in prose. It may be set in uppercase for small navigational labels, but the canonical string is **Beyond the race. Into the data.**

### 1.1 Logo

Files:

- `assets/paddock-logo.svg` — horizontal lockup (mark + wordmark + descriptor)
- The mark alone may be used at small sizes; the wordmark must remain legible.

Rules:

- Use on the dark background `#0B0F14` or a darker surface. Do not place on photography.
- Minimum mark size: 24 px. Minimum horizontal lockup width: 160 px.
- Clear space: at least the height of the P bowl on all sides.
- Do not stretch, rotate, outline, add shadows, or recolour the white elements.
- The red is part of the identity; do not substitute a different red for the mark.
- Do not typeset "PADDOCK" in body copy as a substitute for the wordmark in hero positions.
- Do not reintroduce the former APEXON mark, tagline or wordmark.

The mark uses a geometric P with a red stem and a white bowl, plus a red baseline and three cyan timing ticks. It reads as engineering, timing and structure.

## 2. Colour tokens

### 2.1 Surfaces

| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#0B0F14` | Application background |
| `--sidebar` | `#101720` | Sidebar |
| `--panel` | `#151D27` | Cards and panels |
| `--raised` | `#1B2631` | Raised/selected surfaces |
| `--border` | `#293541` | Default borders |
| `--border-strong` | `#3A4A59` | Hover/focus-adjacent borders |

### 2.2 Text

| Token | Hex | Usage | Contrast note |
|---|---|---|---|
| `--text` | `#F2F5F8` | Primary text | High contrast |
| `--text-secondary` | `#9AA7B4` | Secondary labels | Passes AA on panels |
| `--text-muted-strong` | `#7F8D9B` | Small secondary text | Use where `--muted` is too low |
| `--text-muted` | `#687786` | Decorative labels, non-essential | **Below 4.5:1 on dark; do not use for essential small text** |

### 2.3 Accents and status

| Token | Hex | Usage |
|---|---|---|
| `--red` | `#E10600` | Brand accent, active indicators, emphasis graphics |
| `--red-text` | `#FF6B66` | Red-family **text** on dark backgrounds |
| `--green` | `#24C78B` | Success, positive delta, green flag |
| `--amber` | `#F2B84B` | Warning, partial coverage, medium tyre |
| `--cyan` | `#42B8D5` | Telemetry, focus rings, informational data |
| `--violet` | `#A78BFA` | Additional comparison series |
| `--blue` | `#3B82F6` | Wet tyre, informational charts |

**Contrast rule:** `#E10600` on `#0B0F14` is approximately 3.8:1. It is approved for graphics, borders, large display text and indicators, **not** for small body or label text. Use `--red-text` for red text.

All contrast pairings must be verified in `F1-035`, not assumed from this table.

### 2.4 Tyre compound colours

| Compound | Hex | Additional encoding |
|---|---|---|
| Soft | `#E10600` | Label "S" |
| Medium | `#F2B84B` | Label "M" |
| Hard | `#E7E9EC` | Label "H" |
| Intermediate | `#24C78B` | Label "I" |
| Wet | `#3B82F6` | Label "W" |
| Unknown | `#687786` | Label "?" |

Colour alone is never the only compound indicator.

### 2.5 Semantic use

- **Red** = brand, alerts, active session, red flag. Not the default chart series.
- **Green** = success, gains, green flag. Not "good driver".
- **Amber** = warning, partial data. Not "medium performance".
- **Cyan** = telemetry and focus. Not "best".
- Status meaning must always have text or an icon in addition to colour.

## 3. Typography

| Role | Family | Fallback | Usage |
|---|---|---|---|
| Interface | Inter | system-ui, sans-serif | Body, labels, navigation |
| Headings | Space Grotesk | Inter, sans-serif | Page titles, section headings |
| Numeric / engineering | IBM Plex Mono | ui-monospace, monospace | Telemetry values, lap times, table numbers |

Rules:

- Use `font-variant-numeric: tabular-nums` for all numeric columns and metrics.
- Do not use the mono face for long prose.
- Minimum body size: 14 px desktop, 13 px compact tables.
- Minimum label size: 10 px uppercase with letter-spacing; never below 10 px.

### 3.1 Scale

| Token | Size / line-height | Usage |
|---|---|---|
| `display` | 32 / 1.1 | Rare hero metric |
| `h1` | 28 / 1.2 | Page title |
| `h2` | 20 / 1.3 | Section title |
| `h3` | 13 / 1.4 | Card title, often uppercase |
| `body` | 14 / 1.5 | Default |
| `small` | 12 / 1.5 | Secondary copy |
| `micro` | 10 / 1.4 | Labels, axis text (uppercase, tracked) |

Letter-spacing: `0` for body, `-0.5px` for large headings, `1.5–2px` for uppercase micro labels.

## 4. Spacing and layout

### 4.1 Spacing scale

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64` px.

Use the scale. Do not introduce 7 px, 13 px or 27 px gaps.

### 4.2 Radii

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | 6 px | Tags, small controls |
| `--radius-md` | 8 px | Buttons, inputs |
| `--radius-lg` | 13 px | Cards, panels |
| `--radius-full` | 999 px | Pills, status dots |

### 4.3 Layout grid

| Item | Value |
|---|---|
| Sidebar | 232 px, collapsible to a 64 px icon rail |
| Command bar | 64 px |
| Content max width | 1600 px |
| Desktop gutter | 24–30 px |
| Mobile gutter | 14–16 px |
| Grid | 12 columns desktop, 6 tablet, 4 mobile |
| Breakpoints | 1280, 1050, 700, 480 |

Cards use a 14–16 px internal padding. Dense tables may use 8–12 px.

## 5. Elevation and borders

PADDOCK is flat by default. Hierarchy comes from surface tone and borders, not drop shadows.

- Default card: `--panel`, 1 px `--border`, 13 px radius.
- Raised/selected: `--raised`, 1 px `--border-strong`.
- Overlay/menu: darker surface with a border and a subtle shadow only when it must separate from content.
- Focus: 2 px `--cyan` outline with 2 px offset.

## 6. Iconography

- 24×24 viewBox, 1.7 px stroke, round caps and joins.
- Sprite: `assets/icons.svg`, ids prefixed `i-`.
- Icons are decorative unless they carry meaning; then provide `aria-label` or adjacent text.
- Do not mix filled and stroked icon styles.
- Required set: dashboard, users, flag, calendar, activity, target, gauge, circuit, file, pit, search, bolt, clock, download, info, chevron.

## 7. Components

| Component | Purpose | Required states |
|---|---|---|
| `MetricCard` | One headline number with unit and context | default, loading, missing, partial |
| `SessionPicker` | Season → meeting → session cascade | loading, no sessions, error |
| `SeasonPicker` | Season selection | default, invalid |
| `DriverPicker` | Driver selection, optionally two | search, empty |
| `DataCoverageBadge` | Per-domain coverage | complete, partial, unavailable, unknown |
| `ChartPanel` | Chart frame with title, unit, source, fallback | loading, empty, error, partial |
| `TelemetryLegend` | Channel and driver legend | default |
| `TrackMap` | Verified circuit geometry only | unavailable (must not fake) |
| `StintTimeline` | Compound-by-lap timeline | partial compound data |
| `PitStopTimeline` | Pit events by lap | missing durations |
| `SimulationControlPanel` | Bounded scenario inputs | invalid, at-bound warning |
| `InsightPanel` | Evidence-linked observation | insufficient data |
| `EmptyState` | No data, with next action | — |
| `ErrorState` | Recoverable failure with retry | — |
| `PartialCoverageNotice` | Names the missing domain | — |
| `SkeletonLoader` | Layout-preserving loading | reduced motion |
| `DataTable` | Responsive tabular data | empty, sorted, truncated |
| `Toast` | Non-blocking feedback | assertive/polite |
| `Badge` | Source, compound, status | — |

### 7.1 Component rules

- Every card has a title, and where relevant a unit and source.
- Buttons have text or an accessible label. Icon-only buttons require `aria-label` and a tooltip.
- Inputs have visible labels. Placeholders are not labels.
- Tables use `<th scope>` and a caption where the context is not obvious.
- Do not nest cards more than one level.
- Do not use colour as the only selected/active indicator.

## 8. Motion

### 8.1 Timing

| Token | Duration | Usage |
|---|---|---|
| `instant` | 120 ms | Hover, focus |
| `fast` | 180 ms | Selection, small transitions |
| `normal` | 240 ms | Panel reveal |
| `slow` | 400 ms | Route-level emphasis |
| `max` | 800 ms | Maximum non-blocking transition |

Motion must never delay content. Never fake progress.

### 8.2 PADDOCK motion language

| Cue | Behaviour | Constraint |
|---|---|---|
| Pit-stop loader | Four wheel markers fill sequentially | Loops only while a real request is pending; ≤ 900 ms cycle |
| Starting lights | Five lights sequence once | ≤ 700 ms; route transition only, never a fake wait |
| Track scan | One pass over a circuit outline | Only when geometry is available |
| Chequered flag | Completion micro-state | One pass; accompanied by text |
| Gear shift | Subtle mode transition | Not used for data loading |

### 8.3 Reduced motion

`prefers-reduced-motion: reduce` disables looping loaders, scans and transitions. Static states remain. This is already implemented in the reference prototype and is mandatory in production.

## 9. Data visualisation

### 9.1 Rules

- Always show units.
- Use the mono face for axis labels and tooltips where numeric.
- Tooltips include driver, lap, distance/time, value, unit and source.
- Provide a table fallback for essential charts.
- Distinguish missing vs zero explicitly (gap in line, "no data" marker, never a plotted zero).
- Use consistent driver colours within one comparison; switch to the comparison palette if team colours are illegible.
- Pair colour with line style or direct labels.
- Do not use 3D, gradients behind data, or decorative gridlines that compete with series.
- Do not use red as the default series colour.

### 9.2 Chart selection

| Question | Chart |
|---|---|
| Change over laps/rounds | Line |
| Distribution of lap times | Horizontal box plot or dot strip |
| Gap to leader over time | Line with zero baseline |
| Stint composition | Horizontal stacked timeline |
| Pit durations | Sorted bar or dot plot |
| Speed/throttle/brake vs distance | Multi-panel line, shared x-axis |
| Driver comparison | Small multiples with a shared scale |

Avoid pie charts for more than three categories. Avoid dual axes unless the relationship is essential and labelled.

### 9.3 Comparison palette

`#42B8D5`, `#F2B84B`, `#24C78B`, `#A78BFA`, `#FF6B66`, `#F2F5F8`.

Use at most five series. If more are needed, split into small multiples.

## 10. Accessibility requirements

- WCAG 2.2 AA target for primary flows.
- Visible focus on every interactive element.
- Skip-to-content link.
- Semantic landmarks and heading order.
- Minimum 24×24 px target size; 44×44 px for primary mobile actions.
- `aria-current="page"` on navigation.
- Charts have a text summary and accessible table.
- Loading states use `aria-live="polite"`; errors use the appropriate live region without stealing focus.
- No colour-only status.
- Reduced motion respected.
- Zoom to 200% without loss of content or function.

## 11. Content and tone

| Do | Don't |
|---|---|
| "Median clean-lap pace: 1:32.608 (34 laps)" | "Lightning pace" |
| "Telemetry unavailable for this session" | "No data" with a blank chart |
| "Estimated from 12 clean laps" | "Accurate" |
| "Simulated scenario" | "Predicted result" |
| "Partial coverage: weather missing" | A silent blank panel |

Use sentence case for prose. Uppercase is for short labels only. Never use exclamation marks in analytical copy.

## 12. Prohibited patterns

- Fabricated sample values in production.
- Decorative gauges with no defined scale.
- "Driver rating" badges.
- Rainbow chart palettes.
- Animations that block interaction.
- Red/green as the only win/lose signal.
- Circuit outlines that are not the real circuit.
- Any UI text referring to APEXON, Pitbox, Lapbox or Gridbox.
