import { MODEL_VERSION, validateInputs, type SimulationInputs, type SimulationResult } from "./inputs";

export class ScenarioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScenarioError";
  }
}

export function simulate(inputs: SimulationInputs): SimulationResult {
  const issues = validateInputs(inputs);
  if (issues.length > 0) {
    throw new ScenarioError(issues.map((issue) => issue.message).join(" "));
  }

  const pitLaps = [...inputs.pitLaps].sort((a, b) => a - b);
  const pitSet = new Set(pitLaps);
  const lapTimes: number[] = [];
  let stintStart = 1;

  for (let lap = 1; lap <= inputs.totalLaps; lap += 1) {
    const age = lap - stintStart + (stintStart === 1 ? inputs.tyreAgeAtStart : 0);
    lapTimes.push(inputs.baselineLapSeconds + inputs.degradationSecondsPerLap * age);
    if (pitSet.has(lap)) stintStart = lap + 1;
  }

  const totalTime = lapTimes.reduce((sum, lap) => sum + lap, 0) + pitLaps.length * inputs.pitLossSeconds;
  const warnings: string[] = [
    "Excludes fuel, traffic, weather, safety cars, driver behaviour and compound-specific tyre behaviour."
  ];
  if (inputs.baselineLapSeconds !== inputs.baselineLapSeconds) {
    warnings.push("Baseline lap time is not a number.");
  }

  return {
    modelVersion: MODEL_VERSION,
    inputs: { ...inputs, pitLaps },
    lapTimesSeconds: lapTimes,
    totalTimeSeconds: totalTime,
    pitCount: pitLaps.length,
    valueKind: "simulated",
    warnings
  };
}

export function compareScenarios(a: SimulationResult, b: SimulationResult): number {
  return b.totalTimeSeconds - a.totalTimeSeconds;
}
