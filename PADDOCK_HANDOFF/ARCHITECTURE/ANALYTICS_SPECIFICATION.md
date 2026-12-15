# PADDOCK — Analytics Specification

Status: Proposed v1.0. Every metric here must be implemented as a pure, tested function.
Related: `DATA_DICTIONARY.md`, `SIMULATION_METHODOLOGY.md`.

---

## 1. Principles

1. A metric exists to answer a stated question.
2. Every metric declares its inputs, formula, unit, sample threshold and limitations.
3. Calculated values are `derived`; they are never presented as observed facts.
4. Missing inputs produce `null` plus a reason. They never produce zero.
5. No composite "driver rating" or unexplained pace score is permitted.
6. Comparisons are only valid within the same session (and, where stated, the same constructor).
7. Statistical claims require a stated method. Correlation is not causation.

## 2. Common definitions

### 2.1 Clean lap

A lap is **clean** when all of the following hold:

| Condition | Rule |
|---|---|
| Complete | `durationSeconds !== null` |
| Not pit out | `isPitOutLap !== true` |
| Not pit in | `isPitInLap !== true` |
| Green track | No overlapping yellow/red/SC/VSC/chequered period in race-control data |
| Race start | For race sessions, lap 1 is excluded from pace metrics |
| Session type | Practice/qualifying laps are eligible; in/out laps remain excluded |

If race-control data is unavailable, laps may still be used, but the metric MUST carry the limitation `"track-status filtering unavailable"`. If pit-in status is unknown, the metric carries `"pit-in laps not fully excluded"`.

Outliers are **not** deleted by an arbitrary percentage rule. Robust statistics (median, MAD) handle them. This avoids biasing the sample by deleting genuinely slow but valid laps.

### 2.2 Sample thresholds

| Metric family | Minimum |
|---|---|
| Race pace / consistency | 5 clean laps per driver |
| Qualifying comparison | 1 valid representative lap per driver per session |
| Degradation slope | 5 clean laps in a stint |
| Pit-stop comparison | 2 valid stops per group before showing a median |

Below threshold: `value: null`, `sampleSize` reported, `limitations: ["insufficient sample"]`.

### 2.3 Rounding

- Store and calculate at full precision.
- Display lap times to 3 decimals, deltas to 3 decimals, slopes to 3 decimals, percentages to 1 decimal.
- Never round before aggregation.

## 3. Metric catalogue

| ID | Metric | Unit | Kind | Module |
|---|---|---|---|---|
| AN-001 | Race pace (median clean lap) | s | derived | Drivers, Sessions |
| AN-002 | Pace delta (A vs B) | s | derived | Drivers, Constructors |
| AN-003 | Lap-time consistency (MAD) | s | derived | Drivers |
| AN-004 | Qualifying head-to-head | count | derived | Drivers, Constructors |
| AN-005 | Teammate pace delta | s | derived | Drivers, Constructors |
| AN-006 | Positions gained | positions | derived | Drivers, Sessions |
| AN-007 | Points progression | points | derived | Overview, Drivers, Constructors |
| AN-008 | Finishing-position distribution | count | derived | Drivers |
| AN-009 | Pit duration summary | s | observed/derived | Strategy |
| AN-010 | Stint length | laps | derived | Strategy |
| AN-011 | Observed pace trend by stint | s/lap | derived | Strategy |
| AN-012 | Pit-cycle position change | positions | derived | Strategy |
| AN-013 | Undercut outcome | classification | derived | Strategy |
| AN-014 | Compound usage | count / laps | observed | Strategy |
| AN-015 | Overtake count | count | observed (provider) | Sessions, Drivers |

## 4. Metric definitions

### AN-001 — Race pace

**Question:** What was a driver's representative clean-race pace in this session?

```
racePace = median(cleanLapDurations)
```

- Inputs: `Lap.durationSeconds`, `Lap.isPitOutLap`, `Lap.isPitInLap`, race-control periods.
- Unit: seconds.
- Value kind: derived.
- Missing behaviour: `null` if fewer than 5 clean laps.
- Limitations: circuit-specific; not comparable across events; includes fuel and tyre effects; no correction applied.
- Do not label this "true pace" or "ultimate pace".

### AN-002 — Pace delta

**Question:** How much slower was driver A than driver B in the same session?

```
paceDelta = pace(A) - pace(B)
```

- Positive means **A was slower**. The sign convention must be shown in the UI.
- Only valid when both drivers have ≥5 clean laps in the same session.
- Unit: seconds.
- Report both sample sizes.
- Limitations: a difference in median pace is not a causal explanation; traffic, strategy and tyre state may differ.
- No confidence interval is shown in v1. Do not imply statistical significance.

### AN-003 — Consistency

**Question:** How dispersed were a driver's clean lap times?

```
medianAbsoluteDeviation = median(|lapTime_i - median(lapTimes)|)
```

- Lower is more consistent.
- Unit: seconds.
- Requires ≥5 clean laps.
- Limitations: MAD is sensitive to stint/compound mix. Compare within a session and disclose stint composition. Do not call it "smoothness" or "skill".

### AN-004 — Qualifying head-to-head

**Question:** How often did driver A out-qualify driver B?

For each qualifying session where both drivers set at least one valid lap:

```
winner = driver with the lower best valid lap time
```

- Count wins for A, B and ties.
- Report `n` = number of comparable sessions, excluding sessions with missing data.
- Unit: count.
- Sprint qualifying is excluded by default; if included, label the scope explicitly.
- Limitations: car performance dominates; a head-to-head is not a driver-skill measure.

### AN-005 — Teammate pace delta

**Question:** Within the same car, how did the two drivers compare?

```
teammateDelta = medianCleanPace(driverA) - medianCleanPace(driverB)
```

- Only when both drivers are entered for the same constructor in that session.
- Positive = A slower.
- Requires ≥5 clean laps each.
- Unit: seconds.
- Limitations: setup differences, team orders, damage and tyre allocation are unknown. This is an observed difference, not a verdict.

### AN-006 — Positions gained

```
positionsGained = gridPosition - finishPosition
```

- Positive = gained places; negative = lost.
- Exclude when `gridPosition` is null or 0 (pit-lane start), or when the driver is DNS/DSQ.
- Unit: positions.
- Limitations: first-lap incidents and penalties distort the value. Do not use as a standalone performance rating.

### AN-007 — Points progression

```
pointsAfterRound(r) = Σ points from rounds 1..r
```

- Prefer the provider's standings-by-round where available; otherwise sum race and sprint points from results.
- Validate the summed total against the season standings at the final round. A mismatch must be surfaced, not hidden.
- Unit: points.
- Zero is a valid value.
- Limitations: point systems change by era; do not compare raw totals across seasons without noting the system.

### AN-008 — Finishing-position distribution

- Count of results by finishing position bucket (1, 2, 3, 4–5, 6–10, 11–20, DNF/DSQ).
- Exclude DNS.
- Unit: count.
- Limitations: grid size and reliability era affect the distribution.

### AN-009 — Pit duration summary

**Question:** How long did pit stops take, using a consistent definition?

- Group by `durationKind`: `stop`, `lane`, `provider_composite`, `unknown`.
- Report median and sample size per group.
- Never mix groups in one comparison.
- Jolpica's documented `duration` includes pit entry, exit and red-flag time — label it `provider_composite`, not "stop time".
- OpenF1 `stop_duration` may be null; do not substitute `pit_duration` without relabelling.
- Unit: seconds.
- Limitations: provider semantics differ; ranking across providers is invalid.

### AN-010 — Stint length

```
stintLaps = lapEnd - lapStart + 1
```

- Validate against the number of lap records in the range.
- Unit: laps.
- Limitations: red flags and suspension can break stints; the provider's stint boundary is authoritative.

### AN-011 — Observed pace trend by stint

**Question:** How did lap time change with tyre age within a stint?

Fit an ordinary least-squares line on clean laps within one stint:

```
lapTime = intercept + slope * tyreAge + error
tyreAge = lapNumber - lapStart + tyreAgeAtStart
```

- Report `slope` (s/lap), `R²`, sample size and stint number.
- Require ≥5 clean laps.
- Unit: seconds per lap.
- Limitations:
  - This is an **observed pace trend**, not pure tyre degradation.
  - Fuel load, track evolution, traffic and driving style are not controlled.
  - Do not extrapolate beyond the observed stint length.
  - Do not pool compounds without separate fits and labels.

### AN-012 — Pit-cycle position change

**Question:** What position change occurred across a driver's pit cycle?

```
positionBefore = position on the lap before pit entry
positionAfter  = position 3 laps after the pit exit lap
change = positionBefore - positionAfter
```

- Positive = gained positions across the cycle.
- Requires position samples and a known pit lap. If position data is missing, return `null`.
- Unit: positions.
- Limitations: rivals' pit stops, safety cars and penalties can change the position independently of the stop. This is not an undercut verdict.

### AN-013 — Undercut outcome

**Classification:** `successful`, `unsuccessful`, `neutral`, `not_applicable`.

Conditions for an undercut attempt:

1. Driver A pits on lap `p`.
2. A direct rival B, ahead at the time of A's pit entry, does not pit on laps `p` or `p+1`.
3. A is classified ahead of B by the end of lap `p+3`.

Outcome:

- `successful` if A is ahead by the evaluation lap;
- `unsuccessful` if A remains behind;
- `neutral` if B pits within the window or a safety car/red flag intervenes;
- `not_applicable` if gap/position data is missing.

- Requires interval/position data, pit records and race-control context.
- Value kind: derived interpretation.
- Limitations: this is a defined observational classification, not proof that the stop caused the outcome. Tyre state, traffic and pace differences are not controlled.

### AN-014 — Compound usage

- Count stints and laps per `Compound`.
- `unknown` is reported, never merged into another compound.
- Unit: count / laps.
- Limitations: OpenF1 compound coverage begins in 2023. Pre-2023 strategy analysis is pit-stop-only.

### AN-015 — Overtake count

- Count OpenF1 overtake records for a session and driver.
- Label as provider-reported and potentially incomplete.
- Includes position changes from pit stops and penalties per provider documentation.
- Do not equate it with on-track passes.

## 5. Metrics explicitly not allowed in v1

| Not allowed | Reason |
|---|---|
| Overall driver rating / "pace score" | No defensible composite without a validated model |
| Predicted race winner | Out of scope; simulation is scenario analysis, not prediction |
| "Best driver of the weekend" | Requires subjective weighting |
| Tyre degradation in seconds/lap without caveats | Fuel and track evolution confound it |
| Cross-era comparisons of raw points | Point systems differ |
| Speed-trap ranking as "top speed skill" | Car and slipstream dependent |
| Correlation-based causal claims | Observational data only |

## 6. Statistical policy

- Descriptive statistics only in v1: median, MAD, counts, least-squares slope with R².
- No p-values or significance claims without an approved method and adequate sample.
- Report sample size wherever a derived value is shown.
- Do not compare metrics computed from different session types without labelling the difference.
- Do not compare wet and dry sessions without separating them.

## 7. Provenance requirements per metric

Every metric response includes:

```ts
{
  metricId: "AN-002",
  value: -0.412,
  unit: "s",
  valueKind: "derived",
  sampleSize: { a: 34, b: 36 },
  sessionId: "2024-01-race",
  limitations: ["median pace includes fuel and tyre effects"]
}
```

The UI must be able to render:

- metric name and definition link;
- value and unit;
- sample size;
- source session;
- limitations on demand.

## 8. Test requirements

For every metric:

1. Known fixture produces the expected value.
2. Insufficient sample returns `null`, not `0`.
3. Missing pit/telemetry fields do not throw.
4. Sign conventions are asserted.
5. Cross-session comparison is rejected at the service boundary.
6. A fixture with a missing compound produces `unknown`.
7. A lapped interval string does not break gap calculations.
8. Pit durations of different `durationKind` cannot be aggregated.

## 9. Implementation order

Analytics should be implemented only after:

1. provider adapters and normalisers are validated (`F1-006`–`F1-011`);
2. shared selectors exist (`F1-012`);
3. the relevant module's data is verified for the selected session.

Do not implement module-level metrics against raw provider payloads.
