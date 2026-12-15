# APEXON | Design System

## Brand
APEXON
Descriptor: MOTORSPORT INTELLIGENCE
Tagline: BEYOND THE LIMIT.
Voice: precise, technical, calm, confident. Avoid exaggerated race-broadcast language.

## Visual direction
Dark engineering workstation, not a generic gaming dashboard. Dense but legible. High information hierarchy. Red is a controlled accent, never the default colour for every chart series.

## Tokens
- app background: #0B0F14
- sidebar: #101720
- panel: #151D27
- panel raised: #1B2631
- border: #293541
- primary text: #F2F5F8
- secondary text: #9AA7B4
- muted: #687786
- apex red: #E10600
- positive: #24C78B
- warning: #F2B84B
- info: #42B8D5
- soft: #F3F4F6
- medium: #F2B84B
- hard: #E7E9EC

## Typography
- UI: Inter (system fallback)
- headings: Space Grotesk (system fallback)
- numeric/telemetry: IBM Plex Mono (system fallback)
- Use tabular numbers for metrics.

## Layout
- Desktop sidebar 232px, collapsible to icon rail.
- Top command bar 64px.
- Content max width 1600px.
- 12-column responsive grid.
- Mobile sidebar becomes drawer; filters become compact bottom sheet or inline controls.
- Keep chart titles, units, source status and date/session context visible.

## Navigation
Overview; Drivers; Constructors; Race Sessions; Telemetry; Strategy; Simulator; Circuits; Reports.

## Components
MetricCard, SessionPicker, SeasonPicker, DriverPicker, DataCoverageBadge, ChartPanel, TelemetryLegend, TrackMap, StintTimeline, PitStopTimeline, SimulationControlPanel, InsightPanel, EmptyState, ErrorState, SkeletonLoader, Toast.

## F1-inspired motion language
- Pit-stop loader: four wheel markers fill sequentially.
- Starting lights: five small lights sequence for short route transition.
- Track scan: SVG route stroke draw.
- Chequered flag: simulation completion micro-animation.
- Gear shift: subtle transition between analysis modes.
Rules: max 500-800ms for ordinary transitions; no animation should delay content; respect reduced motion; never fake loading progress.

## Accessibility
WCAG AA contrast target; keyboard navigation; semantic headings; accessible chart summaries/tables; visible focus; reduced motion; no colour-only status communication.

## Data visualisation rules
- Always show units.
- Use consistent driver colours within a comparison.
- Distinguish missing data from zero.
- Tooltips include driver, lap, timestamp/distance, unit and source.
- Provide a tabular fallback for important charts.
- Do not chart placeholder sample values as real race data.
