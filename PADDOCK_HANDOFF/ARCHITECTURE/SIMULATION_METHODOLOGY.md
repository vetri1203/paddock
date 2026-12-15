# PADDOCK — Simulation Methodology (Model v1)

Status: Proposed. Model version: `sim-v1.0.0`.
Implementation task: `F1-026` onward.
Related: `ANALYTICS_SPECIFICATION.md`, `DATA_DICTIONARY.md`.

---

## 1. Purpose

The simulator answers **scenario questions**, not prediction questions.

It exists to show how total race time changes when pit timing, pit loss or a tyre-wear assumption changes, given an explicit baseline. It is a transparent calculator.

It must never claim:

- what would definitely have happened;
- that a driver would have won;
- a probability of victory;
- that unmodelled effects (traffic, safety cars, weather) are included.

Every output is labelled **SIMULATED**.

## 2. Scope of v1

### In scope
- One car, one race distance.
- One or two pit stops (one-stop is the default demonstration).
- A single linear tyre-age effect, configured by the user.
- A single pit-loss value per stop.
- Comparison of two deterministic scenarios.
- Full display of inputs, assumptions and model version.

### Out of scope
- Multi-car interaction, traffic or overtaking.
- Safety cars, virtual safety cars, red flags.
- Weather, track evolution, rubbering-in.
- Fuel load and fuel burn.
- Compound-specific non-linear degradation.
- Tyre warm-up, graining, blistering.
- Driver skill, mistakes, penalties.
- Pit-crew execution variance.
- Race-position simulation.
- Probability or uncertainty intervals presented as forecasts.

These exclusions must appear in the UI, not only in this document.

## 3. Model inputs

All inputs are bounded and validated with Zod. The simulator rejects out-of-range values; it does not clamp silently.

| Input | Type | Default | Allowed range | Notes |
|---|---|---|---|---|
| `totalLaps` | integer | 57 | 5–100 | Race distance |
| `baselineLapSeconds` | number | session median | 60–180 | Reference lap on a new set; see §4.2 |
| `pitLap` | integer \| null | 22 | 1 – totalLaps−1 | Null = no stop |
| `pitLossSeconds` | number | 22.0 | 5–45 | Time lost versus staying out, per stop |
| `degradationSecondsPerLap` | number | 0.080 | 0–0.500 | Linear tyre-age effect |
| `compound` | enum | `medium` | `soft`/`medium`/`hard` | Metadata only in v1; does not change the slope |
| `tyreAgeAtStart` | integer | 0 | 0–30 | Age of the first set at race start |
| `baselineSessionId` | string \| null | null | — | Provenance of the baseline |
| `baselineDriverId` | string \| null | null | — | Provenance of the baseline |

### 3.1 Baseline rules

- If a session/driver baseline is used, it MUST be documented as the **median clean-lap time** from that session (see AN-001).
- A median race lap is **not** a zero-age, zero-fuel theoretical lap. The model therefore tends to overstate absolute totals. This is a known limitation and must be shown.
- Absolute totals are therefore secondary. **Scenario deltas are the primary output.**
- The user may enter a custom baseline, but the result must be labelled `user-provided baseline` and must not be presented as observed.

## 4. Calculation

### 4.1 Equations

For lap `i` in a stint beginning on lap `s` with starting tyre age `a₀`:

```
tyreAge(i) = (i - s) + a₀
lapTime(i) = baselineLapSeconds + degradationSecondsPerLap × tyreAge(i)
```

For a strategy with stops at laps `p₁ … pₖ`:

```
stint 1: laps 1 … p₁,        a₀ = tyreAgeAtStart
stint 2: laps p₁+1 … p₂,     a₀ = 0
stint k: laps pₖ₋₁+1 … N,    a₀ = 0

totalTime = Σ lapTime(i) + k × pitLossSeconds
```

Notes:

- The pit lap itself is modelled as a normal flying lap plus the pit loss. The model does not attempt to model the pit-entry/exit lap time separately.
- `pitLossSeconds` is the **net time lost relative to not stopping**, not the stationary time. The UI must say so.
- No randomness, clock or network access is permitted inside the calculation.

### 4.2 Worked example

Inputs: `N = 10`, `baseline = 90.0 s`, `deg = 0.1 s/lap`, one stop on lap 5, `pitLoss = 20 s`, `tyreAgeAtStart = 0`.

Stint 1 (laps 1–5), ages 0–4:

```
5 × 90 + 0.1 × (0+1+2+3+4) = 450 + 1.0 = 451.0 s
```

Stint 2 (laps 6–10), ages 0–4:

```
451.0 s
```

Total:

```
451.0 + 451.0 + 20 = 922.0 s
```

No-stop comparison, ages 0–9:

```
10 × 90 + 0.1 × 45 = 904.5 s
```

Delta (one-stop minus no-stop): `+17.5 s`, i.e. the one-stop is slower under these assumptions.

### 4.3 Comparison semantics

```
delta = totalTime(scenarioB) - totalTime(scenarioA)
```

- Negative: scenario B is faster under the model.
- Positive: scenario B is slower.
- The UI must state the sign convention next to the number.
- Comparisons are valid only when both scenarios share the same baseline, pit loss and degradation assumptions, unless the UI explicitly shows which assumption changed.

## 5. Determinism and reproducibility

### 5.1 Requirements

1. No `Math.random()`.
2. No `Date.now()` inside the model; timestamps are inputs.
3. No locale-dependent formatting inside calculation.
4. Same inputs + same model version → byte-identical output.
5. Floating-point results are rounded only at presentation time.

### 5.2 Scenario hash

Canonicalise the scenario:

```ts
const canonical = JSON.stringify({
  modelVersion,
  inputs: sortKeysDeep({
    totalLaps,
    baselineLapSeconds,
    pitLap,
    pitLossSeconds,
    degradationSecondsPerLap,
    compound,
    tyreAgeAtStart,
    baselineSessionId,
    baselineDriverId
  })
});
const scenarioHash = sha256(canonical);
```

The result displays:

- `modelVersion`
- `scenarioHash`
- the exact inputs used
- the baseline provenance

Re-running the same hash must reproduce the same output. This is tested in `F1-031`.

### 5.3 Versioning

| Change | Version bump |
|---|---|
| Equation change, new modelled effect | Major (`sim-v2.0.0`) |
| New optional input with unchanged default behaviour | Minor (`sim-v1.1.0`) |
| Bug fix that changes outputs | Major or minor, never silent patch |
| UI-only change | No model bump |

Old results must not be silently recomputed under a new model. If a stored result is displayed, show the model version that produced it.

## 6. Validation

Validation in `F1-032` must include:

1. **Arithmetic tests** — hand-computed cases, including the worked example.
2. **Property tests** — increasing `pitLoss` never lowers total time; increasing `pitLap` may change the delta in a predictable direction; zero degradation and zero pit loss produce a known result.
3. **Boundary tests** — `pitLap = 1`, `pitLap = totalLaps − 1`, `totalLaps = 5`, zero and maximum degradation.
4. **Reproducibility tests** — same input hash produces the same output across runs and processes.
5. **Historical sanity checks** — for selected real one-stop races, compare the modelled pit-window delta direction against observed outcomes. Document errors; do not tune parameters to fit one race.
6. **No-network test** — the model runs with network disabled.

Validation must report what failed. A model that is "roughly right" is not a passing test.

## 7. Uncertainty and sensitivity

- v1 does **not** produce confidence intervals.
- The UI MAY offer a sensitivity view: recompute the delta while varying pit loss by ±2 s and degradation by ±0.02 s/lap. Each recomputation is a separate deterministic scenario.
- Sensitivity output is labelled `estimated sensitivity`, not a probability.
- No simulation result may be described as "likely" without a statistical model that justifies the word.

## 8. UI presentation requirements

The simulator screen must show, in this order:

1. **Simulated badge** and model version.
2. Scenario inputs, with units and ranges.
3. Assumptions, including every exclusion in §2.
4. Baseline source (session, driver, median clean lap, sample size).
5. Result: total time, pit count, delta, sign convention.
6. Warnings when the baseline is missing, the sample is small, or a parameter sits at its bound.
7. A link to this methodology document.

The result panel must not use celebratory language, podiums or "winner" styling.

## 9. Data provenance in results

```ts
interface SimulationResult {
  scenarioId: string;
  scenarioHash: string;
  modelVersion: string;
  inputs: SimulationInputs;
  totalTimeSeconds: number;
  lapTimesSeconds: number[];
  pitCount: number;
  deltaSeconds: number | null;
  valueKind: "simulated";
  warnings: string[];
  baseline: {
    sessionId: string | null;
    driverId: string | null;
    lapSeconds: number | null;
    sampleSize: number | null;
    source: "observed_median" | "user_provided" | "missing";
  };
}
```

`valueKind` is always `"simulated"`. It must never be merged with observed data.

## 10. Failure behaviour

| Condition | Behaviour |
|---|---|
| Baseline missing | Block the result; explain what is required |
| Baseline sample < 5 laps | Allow only with a visible warning, or block by policy |
| `pitLap` outside bounds | Inline validation error; no calculation |
| `totalLaps` < 5 | Reject |
| Degradation 0 and pit loss 0 | Allow; result is a valid degenerate case |
| Numerical overflow/NaN | Reject with an internal error, never render `NaN` |
| Model version mismatch with stored result | Show stored version; do not recalculate silently |

## 11. Explicit non-claims

Every result view must include, in readable text:

> This is a deterministic scenario calculation, not a prediction. It excludes fuel, traffic, weather, safety cars, driver behaviour and compound-specific tyre behaviour. Different assumptions produce different results.

## 12. Future model work (not approved)

- Multi-stop optimisation.
- Compound-specific degradation curves fitted from observed stints.
- Fuel-effect correction with a documented model.
- Traffic and pit-window interaction.
- Safety-car scenario with explicit, user-visible parameters.
- Uncertainty ranges derived from observed residuals.

Each of these requires a new methodology version and a decision record.
