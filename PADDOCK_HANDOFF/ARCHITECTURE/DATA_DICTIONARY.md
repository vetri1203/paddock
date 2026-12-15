# PADDOCK — Data Dictionary & Domain Model

Status: Proposed canonical model.
Provider-specific fields must not be used directly by analytics or UI. This document defines the internal contract.

---

## 1. Conventions

| Concern | Rule |
|---|---|
| Missing values | `null` always. Never `0`, `""`, `"N/A"` or `NaN` in domain data. |
| Time | ISO 8601 UTC strings at boundaries; numeric seconds for calculations. |
| Distance | Metres. |
| Speed | km/h. |
| Temperature | Celsius. |
| Pressure | hPa. |
| Throttle | Percent, 0–100, when the provider defines it as such. |
| Brake | Preserve source semantics; see §7.3. Do not assume percent. |
| Tyre age | Completed laps on the current set, integer. |
| Points | Numeric, may be fractional (e.g. sprint/fastest-lap rules where applicable). |
| IDs | Opaque strings internally. Never derive identity from a display name. |

## 2. Identity strategy

Cross-provider identity is the hardest part of the model. PADDOCK uses **canonical keys plus provider keys**, never a single provider's ID as the domain ID.

### 2.1 Canonical IDs

```ts
type SeasonId = string;        // "2024"
type MeetingId = string;       // "2024-01" (season-round)
type SessionId = string;       // "2024-01-race"
type CircuitId = string;       // Jolpica circuitId, e.g. "bahrain"
type DriverId = string;        // Jolpica driverId, e.g. "max_verstappen"
type ConstructorId = string;   // Jolpica constructorId, e.g. "red_bull"
```

`MeetingId` assumes a season + round is unique. It is. `SessionId` extends it with a canonical session type. A sprint weekend has `sprint_qualifying`, `sprint` and `race` sessions.

### 2.2 Provider keys

```ts
interface ProviderKeys {
  jolpica?: {
    season: string;
    round: string;
    driverId?: string;
    constructorId?: string;
    circuitId?: string;
  };
  openf1?: {
    meetingKey: number;
    sessionKey: number;
    driverNumber?: number;
  };
}
```

### 2.3 Driver mapping warning

- Jolpica `driverId` is stable across seasons.
- OpenF1 identifies drivers by `driver_number`, which is **season-scoped** and may change between seasons.
- Never use `driver_number` alone as a global identity. Resolve it through OpenF1's `drivers` endpoint for the relevant session, then map to a canonical `DriverId`.
- Store the mapping with its season/session scope. If a mapping is ambiguous, mark the record `unknown` and exclude it from cross-season analytics.

## 3. Entity overview

```
Season 1───* Meeting 1───* Session 1───* Lap
   │            │             │  │
   │            │             │  ├──* TelemetrySample
   │            │             │  ├──* PositionSample / IntervalSample
   │            │             │  ├──* Stint 1───* PitStop
   │            │             │  ├──* WeatherSample
   │            │             │  └──* RaceControlMessage
   │            │             │
   │            │             └──* SessionResult ── Driver / Constructor
   │            └── Circuit
   └──* StandingsEntry ── Driver / Constructor

SimulationScenario 1───1 SimulationResult
```

## 4. Core entities

### 4.1 Season

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `SeasonId` | no | Year string |
| `year` | `number` | no | 4-digit year |
| `rounds` | `number \| null` | yes | Null until calendar is loaded |
| `isCurrent` | `boolean` | no | Derived at request time, not stored permanently |

### 4.2 Circuit

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `CircuitId` | no | Jolpica `circuitId` |
| `name` | `string` | no | Official circuit name |
| `locality` | `string \| null` | yes | City/locality |
| `country` | `string \| null` | yes | Country name |
| `latitude` | `number \| null` | yes | Degrees, only when provider supplies it |
| `longitude` | `number \| null` | yes | Degrees |
| `altitude` | `number \| null` | yes | Metres |
| `url` | `string \| null` | yes | Reference URL |
| `geometry` | `CircuitGeometry \| null` | yes | Only from a verified geometry source; never synthesised |

`CircuitGeometry` is an ordered list of coordinates plus a source and licence field. It is **not** populated from telemetry traces or guessed from car positions.

### 4.3 Meeting

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `MeetingId` | no | `season-round` |
| `seasonId` | `SeasonId` | no | |
| `round` | `number` | no | 1-based |
| `name` | `string` | no | Grand Prix name |
| `circuitId` | `CircuitId` | yes | Can be missing in malformed historical data |
| `dateStart` | `string \| null` | yes | ISO 8601; date only when time unknown |
| `dateEnd` | `string \| null` | yes | |
| `providerKeys` | `ProviderKeys` | no | |

### 4.4 Session

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `SessionId` | no | `meetingId-sessionType` |
| `meetingId` | `MeetingId` | no | |
| `type` | `SessionType` | no | Canonical enum |
| `name` | `string` | no | Display name, e.g. "Practice 2" |
| `dateStart` | `string \| null` | yes | UTC |
| `dateEnd` | `string \| null` | yes | UTC |
| `status` | `SessionStatus` | no | `scheduled`, `live`, `completed`, `cancelled`, `unknown` |
| `providerKeys` | `ProviderKeys` | no | |
| `coverage` | `CoverageReport` | no | Populated per source |

### 4.5 Driver

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `DriverId` | no | Jolpica ID |
| `code` | `string \| null` | yes | 3-letter code, e.g. `VER` |
| `number` | `number \| null` | yes | Permanent number; season entries may differ |
| `firstName` | `string \| null` | yes | |
| `lastName` | `string` | no | |
| `fullName` | `string` | no | Derived display value |
| `nationality` | `string \| null` | yes | |
| `dateOfBirth` | `string \| null` | yes | ISO date |
| `url` | `string \| null` | yes | Reference |

Driver-team affiliation is **not** a field on Driver. It belongs to `SessionEntry` / results, because it changes by season and mid-season.

### 4.6 Constructor

| Field | Type | Null | Notes |
|---|---|---|---|
| `id` | `ConstructorId` | no | Jolpica ID |
| `name` | `string` | no | Historical naming may vary; record source |
| `nationality` | `string \| null` | yes | |
| `url` | `string \| null` | yes | |
| `colour` | `string \| null` | yes | Hex without `#`, only when a verified source supplies it |

### 4.7 SessionEntry

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `constructorId` | `ConstructorId` | yes | Unknown for some historical sessions |
| `number` | `number \| null` | yes | Car number in that session |
| `teamName` | `string \| null` | yes | Display only |

## 5. Results and standings

### 5.1 ResultRecord (race / sprint / qualifying)

One shape with nullable discipline-specific fields is preferred over three near-duplicate types.

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `constructorId` | `ConstructorId` | yes | |
| `position` | `number \| null` | yes | Null if unclassified |
| `positionText` | `string \| null` | yes | Preserve provider text, e.g. `R` for retirement |
| `points` | `number \| null` | yes | Null if not applicable |
| `grid` | `number \| null` | yes | Starting position; 0/`null` semantics must follow the provider, documented |
| `laps` | `number \| null` | yes | |
| `status` | `string \| null` | yes | Provider status text |
| `timeMillis` | `number \| null` | yes | Total time in ms when supplied |
| `timeText` | `string \| null` | yes | Provider display string |
| `fastestLapRank` | `number \| null` | yes | |
| `fastestLapNumber` | `number \| null` | yes | |
| `fastestLapTimeSeconds` | `number \| null` | yes | |
| `qualifying` | `QualifyingPhases \| null` | yes | `q1/q2/q3` seconds, only for qualifying |
| `provenance` | `Provenance` | no | |

### 5.2 StandingsEntry

| Field | Type | Null | Notes |
|---|---|---|---|
| `seasonId` | `SeasonId` | no | |
| `afterRound` | `number \| null` | yes | Null when season-level only |
| `position` | `number \| null` | yes | |
| `points` | `number` | no | Zero is a legitimate value |
| `wins` | `number \| null` | yes | |
| `driverId` | `DriverId \| null` | yes | Exactly one of driver/constructor is set |
| `constructorId` | `ConstructorId \| null` | yes | |
| `provenance` | `Provenance` | no | |

## 6. Lap and telemetry entities

### 6.1 Lap

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `lapNumber` | `number` | no | 1-based |
| `startTime` | `string \| null` | yes | UTC; OpenF1 describes `date_start` as approximate |
| `durationSeconds` | `number \| null` | yes | Full lap time; null when incomplete |
| `sector1Seconds` | `number \| null` | yes | |
| `sector2Seconds` | `number \| null` | yes | |
| `sector3Seconds` | `number \| null` | yes | |
| `speedTrapKph` | `number \| null` | yes | |
| `isPitOutLap` | `boolean \| null` | yes | Null when provider cannot say |
| `isPitInLap` | `boolean \| null` | yes | Derived only when pit records support it; otherwise null |
| `isDeleted` | `boolean \| null` | yes | Only if provider supplies deletion status |
| `sectorSegments` | `LapSegment[][] \| null` | yes | Provider status codes; meaning must be documented before use |
| `provenance` | `Provenance` | no | |

### 6.2 TelemetrySample

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `timestamp` | `string` | no | UTC sample time |
| `speedKph` | `number \| null` | yes | |
| `throttlePct` | `number \| null` | yes | 0–100 per OpenF1 documentation |
| `brake` | `number \| null` | yes | Source value; see §7.3 |
| `gear` | `number \| null` | yes | 0 = neutral per OpenF1 |
| `rpm` | `number \| null` | yes | |
| `drs` | `DrsState \| null` | yes | Normalised enum; raw code retained in provenance/debug |
| `distanceM` | `number \| null` | yes | Only if derived by a documented method |

`car_data` from OpenF1 is timestamped, **not distance-indexed**. Distance alignment is a derived step. Its method (speed integration, circuit length normalisation, or provider location) must be documented and tested before use.

### 6.3 LocationSample

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `timestamp` | `string` | no | UTC |
| `x` | `number` | no | Provider coordinate; not guaranteed to be metres |
| `y` | `number` | no | |
| `z` | `number \| null` | yes | |

Coordinate units and orientation must be verified. `location` is not automatically a circuit map.

### 6.4 PositionSample / IntervalSample

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `timestamp` | `string` | no | |
| `position` | `number \| null` | yes | Position samples |
| `gapToLeaderSeconds` | `number \| null \| "lapped"` | yes | OpenF1 may return `"+1 LAP"`; normalise to `"lapped"` or null plus raw text |
| `intervalSeconds` | `number \| null \| "lapped"` | yes | Gap to car ahead |

## 7. Strategy entities

### 7.1 Stint

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `stintNumber` | `number` | no | 1-based |
| `lapStart` | `number` | no | |
| `lapEnd` | `number` | no | |
| `compound` | `Compound` | no | `unknown` if not provided |
| `tyreAgeAtStart` | `number \| null` | yes | Laps |

### 7.2 PitStop

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `driverId` | `DriverId` | no | |
| `lapNumber` | `number \| null` | yes | |
| `timestamp` | `string \| null` | yes | |
| `stopDurationSeconds` | `number \| null` | yes | Stationary time, only if provider defines it |
| `laneDurationSeconds` | `number \| null` | yes | Pit-lane traversal time |
| `pitDurationSeconds` | `number \| null` | yes | Provider composite |
| `providerDurationRaw` | `string \| null` | yes | Jolpica `duration` string, retained for audit |
| `durationKind` | `"stop" \| "lane" \| "provider_composite" \| "unknown"` | no | Required to prevent invalid comparisons |

**Never compare pit durations across providers without checking `durationKind`.** Jolpica documents its `duration` as including pit entry, exit and red-flag time. OpenF1's `pit_duration`, `lane_duration` and `stop_duration` are distinct fields and `stop_duration` is often null.

### 7.3 Brake semantics

OpenF1 `car_data.brake` is documented as `100` when pressed and `0` when not. Preserve the numeric value, and expose a normalised `isBraking` boolean only after the mapping is verified in F1-007/F1-021. Do not present it as a continuous percentage without evidence.

### 7.4 WeatherSample

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `timestamp` | `string` | no | |
| `airTemperatureC` | `number \| null` | yes | |
| `trackTemperatureC` | `number \| null` | yes | |
| `humidityPct` | `number \| null` | yes | |
| `pressureHpa` | `number \| null` | yes | |
| `rainfall` | `boolean \| number \| null` | yes | Preserve provider representation |
| `windSpeedMps` | `number \| null` | yes | Unit must be confirmed per provider |
| `windDirectionDeg` | `number \| null` | yes | |

### 7.5 RaceControlMessage

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | |
| `timestamp` | `string` | no | |
| `category` | `string \| null` | yes | e.g. flag, safety car, DRS |
| `flag` | `FlagState \| null` | yes | Normalised where possible |
| `scope` | `string \| null` | yes | Track / sector / driver |
| `sector` | `number \| null` | yes | |
| `driverId` | `DriverId \| null` | yes | |
| `message` | `string` | no | Provider text, rendered as text |
| `raw` | `Record<string, unknown> \| null` | yes | Debug only; never rendered |

### 7.6 Overtake

| Field | Type | Null | Notes |
|---|---|---|---|
| `sessionId` | `SessionId` | no | Race sessions only |
| `timestamp` | `string \| null` | yes | |
| `overtakingDriverId` | `DriverId` | no | |
| `overtakenDriverId` | `DriverId` | no | |
| `position` | `number \| null` | yes | Position gained |

OpenF1 states that overtakes may be incomplete and include pit-stop/penalty position changes. Label accordingly.

## 8. Simulation entities

### 8.1 SimulationScenario

| Field | Type | Null | Notes |
|---|---|---|---|
| `scenarioId` | `string` | no | Client-generated opaque ID |
| `modelVersion` | `string` | no | e.g. `sim-v1.0.0` |
| `baselineSessionId` | `SessionId \| null` | yes | Required for a real-data baseline |
| `driverId` | `DriverId \| null` | yes | |
| `inputs` | `SimulationInputs` | no | See simulation methodology |
| `assumptions` | `string[]` | no | Human-readable |
| `createdAt` | `string` | no | ISO UTC, supplied as input |

### 8.2 SimulationResult

| Field | Type | Null | Notes |
|---|---|---|---|
| `scenarioId` | `string` | no | |
| `modelVersion` | `string` | no | |
| `totalTimeSeconds` | `number` | no | |
| `lapTimesSeconds` | `number[]` | no | One per lap |
| `pitCount` | `number` | no | |
| `deltaSeconds` | `number \| null` | yes | Versus comparison scenario |
| `valueKind` | `"simulated"` | no | Always simulated |
| `warnings` | `string[]` | no | e.g. baseline missing, parameter at bound |

## 9. Shared enums

```ts
type SessionType =
  | "practice" | "qualifying" | "sprint_qualifying"
  | "sprint" | "race" | "unknown";

type SessionStatus =
  | "scheduled" | "live" | "completed" | "cancelled" | "unknown";

type Compound =
  | "soft" | "medium" | "hard"
  | "intermediate" | "wet" | "unknown";

type DrsState =
  | "off" | "eligible" | "on" | "unknown";

type FlagState =
  | "green" | "yellow" | "double_yellow" | "red"
  | "safety_car" | "virtual_safety_car" | "chequered" | "unknown";

type ValueKind = "observed" | "derived" | "estimated" | "simulated";

type CoverageStatus = "complete" | "partial" | "unavailable" | "unknown";
```

## 10. Provenance and coverage

```ts
interface Provenance {
  provider: "jolpica" | "openf1" | "derived";
  providerRecordId?: string;
  fetchedAt: string;
  sourceTimestamp?: string;
  coverage: CoverageStatus;
  valueKind: ValueKind;
}

interface CoverageReport {
  results: CoverageStatus;
  laps: CoverageStatus;
  telemetry: CoverageStatus;
  location: CoverageStatus;
  stints: CoverageStatus;
  pit: CoverageStatus;
  weather: CoverageStatus;
  raceControl: CoverageStatus;
  checkedAt: string;
}
```

`CoverageReport` is per session and per domain. A session is never simply "available" or "unavailable".

## 11. Derived metric record

Analytics return a wrapper so the UI cannot accidentally present a calculated value as observed:

```ts
interface MetricValue {
  metricId: string;          // matches ANALYTICS_SPECIFICATION.md
  value: number | null;
  unit: string;              // "s" | "s/lap" | "count" | "positions" | "percent"
  valueKind: ValueKind;      // "derived" for metrics
  sampleSize: number;
  limitations: string[];
}
```

## 12. Display formatting

| Value | Rule | Example |
|---|---|---|
| Lap time | `m:ss.sss` | `1:32.608` |
| Gap | Signed seconds, 3 decimals | `+1.284` |
| Long duration | `h:mm:ss` | `1:32:07` |
| Percentage | One decimal | `62.4%` |
| Temperature | One decimal + `°C` | `31.2 °C` |
| Speed | Integer + `km/h` | `312 km/h` |
| Distance | Integer + `m` or `km` by magnitude | `1,204 m` / `5.3 km` |
| Tyre age | Integer + `laps` | `7 laps` |
| Points | Up to one decimal | `24.5` |

Formatting lives in `lib/format.ts`. Analytics never format; components never calculate.

## 13. Data integrity tests

1. Missing provider field → normalised `null`, never `0`.
2. Duplicate records → deterministic de-duplication with a documented key.
3. Pagination cap → `truncated: true` and a visible notice.
4. Unknown compound → `unknown`, not `medium`.
5. Lapped gap → `"lapped"` or null, never a fake number.
6. OpenF1 `404` empty result → `NoData`, not `InternalError`.
7. Pit durations with different `durationKind` cannot be co-plotted as equivalent.
8. A session with missing telemetry never produces telemetry samples.
