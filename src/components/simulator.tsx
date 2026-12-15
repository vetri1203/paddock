"use client";

import { useMemo, useState } from "react";
import { Badge, Panel, StatCard } from "@/components/ui";
import { MODEL_VERSION, scenarioHash, validateInputs, type SimulationInputs } from "@/simulation/inputs";
import { compareScenarios, simulate } from "@/simulation/model";
import { formatDurationClock, cn } from "@/lib/format";

interface FormState {
  totalLaps: string;
  baselineLapSeconds: string;
  pitLapA: string;
  pitLapB: string;
  pitLossSeconds: string;
  degradationSecondsPerLap: string;
  tyreAgeAtStart: string;
}

const INITIAL: FormState = {
  totalLaps: "57",
  baselineLapSeconds: "90",
  pitLapA: "22",
  pitLapB: "28",
  pitLossSeconds: "22",
  degradationSecondsPerLap: "0.08",
  tyreAgeAtStart: "0"
};

function parseForm(form: FormState): SimulationInputs {
  return {
    totalLaps: Number(form.totalLaps),
    baselineLapSeconds: Number(form.baselineLapSeconds),
    pitLaps: [Number(form.pitLapA), Number(form.pitLapB)].filter((value) => Number.isInteger(value) && value > 0),
    pitLossSeconds: Number(form.pitLossSeconds),
    degradationSecondsPerLap: Number(form.degradationSecondsPerLap),
    tyreAgeAtStart: Number(form.tyreAgeAtStart)
  };
}

export function Simulator() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [ran, setRan] = useState(false);
  const [hashes, setHashes] = useState<{ a: string; b: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputs = useMemo(() => parseForm(form), [form]);
  const issues = validateInputs(inputs);
  const scenarioA = useMemo(() => (issues.length === 0 ? simulate({ ...inputs, pitLaps: inputs.pitLaps[0] ? [inputs.pitLaps[0]] : [] }) : null), [inputs, issues.length]);
  const scenarioB = useMemo(() => (issues.length === 0 ? simulate({ ...inputs, pitLaps: inputs.pitLaps[1] ? [inputs.pitLaps[1]] : [] }) : null), [inputs, issues.length]);
  const delta = scenarioA && scenarioB ? compareScenarios(scenarioA, scenarioB) : null;

  async function run() {
    setRan(true);
    if (issues.length > 0) {
      setError(issues[0].message);
      setHashes(null);
      return;
    }
    setError(null);
    const [a, b] = await Promise.all([
      scenarioHash({ ...inputs, pitLaps: inputs.pitLaps[0] ? [inputs.pitLaps[0]] : [] }),
      scenarioHash({ ...inputs, pitLaps: inputs.pitLaps[1] ? [inputs.pitLaps[1]] : [] })
    ]);
    setHashes({ a, b });
  }

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setRan(false);
    setHashes(null);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="grid gap-4">
        <Panel title="Scenario inputs" tag="Model v1">
          <div className="grid gap-3">
            {[
              { key: "totalLaps" as const, label: "Race distance (laps)", step: "1", min: "5", max: "100" },
              { key: "baselineLapSeconds" as const, label: "Baseline lap time (s)", step: "0.1", min: "60", max: "180" },
              { key: "pitLapA" as const, label: "Scenario A pit lap", step: "1", min: "1", max: "99" },
              { key: "pitLapB" as const, label: "Scenario B pit lap", step: "1", min: "1", max: "99" },
              { key: "pitLossSeconds" as const, label: "Pit loss (s)", step: "0.5", min: "5", max: "45" },
              { key: "degradationSecondsPerLap" as const, label: "Degradation (s/lap)", step: "0.01", min: "0", max: "0.5" },
              { key: "tyreAgeAtStart" as const, label: "Tyre age at start (laps)", step: "1", min: "0", max: "30" }
            ].map((field) => (
              <label key={field.key} className="grid gap-1.5">
                <span className="label">{field.label}</span>
                <input
                  type="number"
                  className="field w-full font-mono"
                  value={form[field.key]}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  onChange={(event) => update(field.key, event.target.value)}
                />
              </label>
            ))}
            <button type="button" className="btn btn-primary mt-1 w-full" onClick={run}>
              Run deterministic comparison
            </button>
            {error ? <p className="text-[11px] leading-relaxed text-redtext" role="alert">{error}</p> : null}
          </div>
        </Panel>

        <Panel title="Assumptions" tag="Explicit">
          <ul className="grid gap-1.5 text-[10px] leading-relaxed text-muted">
            <li>· One car, one linear tyre-age effect.</li>
            <li>· Pit loss is time lost versus staying out, not stationary time.</li>
            <li>· Baseline is user-provided; it is not a zero-fuel theoretical lap.</li>
            <li>· Excludes traffic, weather, safety cars, fuel, driver behaviour and compound curves.</li>
            <li>· Same inputs and model version always produce the same output.</li>
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Scenario A total" value={scenarioA && ran ? formatDurationClock(scenarioA.totalTimeSeconds) : "—"} note={scenarioA && ran ? `Pit lap ${form.pitLapA} · simulated` : "Run to calculate"} accent="cyan" />
          <StatCard label="Scenario B total" value={scenarioB && ran ? formatDurationClock(scenarioB.totalTimeSeconds) : "—"} note={scenarioB && ran ? `Pit lap ${form.pitLapB} · simulated` : "Run to calculate"} />
          <StatCard
            label="Delta B − A"
            value={delta === null || !ran ? "—" : `${delta >= 0 ? "+" : ""}${delta.toFixed(3)} s`}
            note={delta === null || !ran ? "Negative means B is faster" : delta < 0 ? "B is faster under the model" : delta > 0 ? "A is faster under the model" : "Equal under the model"}
            accent={delta !== null && delta < 0 ? "green" : "amber"}
          />
          <StatCard label="Model" value={MODEL_VERSION} note="Deterministic · simulated" />
        </div>

        <Panel title="Scenario output" tag="Simulated">
          {!ran || !scenarioA || !scenarioB ? (
            <div className="rounded-lg border border-dashed border-[#354453] p-8 text-center">
              <div className="text-sm font-semibold text-ink">Awaiting calculation</div>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
                Configure a baseline, pit loss and tyre-age assumption, then run the comparison. Results are scenario calculations,
                not race predictions.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="amber">Simulated</Badge>
                <Badge tone="cyan">{MODEL_VERSION}</Badge>
                <span className="text-[10px] text-dim">Sign convention: delta = B − A</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { name: "Scenario A", result: scenarioA, hash: hashes?.a, lap: form.pitLapA },
                  { name: "Scenario B", result: scenarioB, hash: hashes?.b, lap: form.pitLapB }
                ].map((scenario) => (
                  <div key={scenario.name} className="rounded-lg border border-border bg-[#101a23] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-dim">{scenario.name}</span>
                      <span className="font-mono text-[10px] text-muted">Pit lap {scenario.lap}</span>
                    </div>
                    <div className="mt-2 font-mono text-xl font-semibold text-ink">{formatDurationClock(scenario.result.totalTimeSeconds)}</div>
                    <div className="mt-1 text-[10px] text-dim">{scenario.result.pitCount} stop{scenario.result.pitCount === 1 ? "" : "s"} · baseline {inputs.baselineLapSeconds}s</div>
                    {scenario.hash ? <div className="mt-2 break-all font-mono text-[8px] text-dim">hash {scenario.hash.slice(0, 16)}…</div> : null}
                  </div>
                ))}
              </div>
              <div className="notice">
                <strong className="text-amber">Not a prediction.</strong> This calculation excludes fuel, traffic, weather, safety cars,
                driver behaviour and compound-specific tyre behaviour. Different assumptions produce different results.
              </div>
              <details className="text-[10px] text-dim">
                <summary className="cursor-pointer">View lap-by-lap modelled times</summary>
                <div className="scroll-x mt-2">
                  <table className="data-table">
                    <thead>
                      <tr><th>Lap</th><th className="text-right">Scenario A (s)</th><th className="text-right">Scenario B (s)</th></tr>
                    </thead>
                    <tbody>
                      {scenarioA.lapTimesSeconds.map((lap, index) => (
                        <tr key={index}>
                          <td className="num">{index + 1}</td>
                          <td className={cn("num text-right", scenarioA.inputs.pitLaps.includes(index + 1) ? "text-amber" : "text-muted")}>{lap.toFixed(3)}</td>
                          <td className={cn("num text-right", scenarioB.inputs.pitLaps.includes(index + 1) ? "text-amber" : "text-muted")}>{scenarioB.lapTimesSeconds[index]?.toFixed(3) ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </div>
          )}
        </Panel>

        <Panel title="Method and reproducibility" tag="Model card">
          <div className="grid gap-3 text-[11px] leading-relaxed text-muted">
            <p>
              Each lap is modelled as <span className="font-mono text-ink">baseline + degradation × tyre age</span>. Pit loss is added once per stop.
              The same inputs and model version produce identical output.
            </p>
            <p>
              Scenario A and B share the same baseline, pit loss and degradation assumptions; only the pit lap changes. The delta isolates
              that timing change under the model.
            </p>
            <p className="text-dim">
              Full methodology: <span className="font-mono">ARCHITECTURE/SIMULATION_METHODOLOGY.md</span>. This UI does not use observed race data
              unless a baseline is entered explicitly by the user.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
