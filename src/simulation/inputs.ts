export const MODEL_VERSION = "sim-v1.0.0";

export interface SimulationInputs {
  totalLaps: number;
  baselineLapSeconds: number;
  pitLaps: number[];
  pitLossSeconds: number;
  degradationSecondsPerLap: number;
  tyreAgeAtStart: number;
}

export interface SimulationResult {
  modelVersion: string;
  inputs: SimulationInputs;
  lapTimesSeconds: number[];
  totalTimeSeconds: number;
  pitCount: number;
  valueKind: "simulated";
  warnings: string[];
}

export const DEFAULT_INPUTS: SimulationInputs = {
  totalLaps: 57,
  baselineLapSeconds: 90,
  pitLaps: [22],
  pitLossSeconds: 22,
  degradationSecondsPerLap: 0.08,
  tyreAgeAtStart: 0
};

export interface ValidationIssue {
  field: keyof SimulationInputs;
  message: string;
}

export function validateInputs(inputs: SimulationInputs): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!Number.isInteger(inputs.totalLaps) || inputs.totalLaps < 5 || inputs.totalLaps > 100) {
    issues.push({ field: "totalLaps", message: "Race distance must be a whole number between 5 and 100 laps." });
  }
  if (!Number.isFinite(inputs.baselineLapSeconds) || inputs.baselineLapSeconds < 60 || inputs.baselineLapSeconds > 180) {
    issues.push({ field: "baselineLapSeconds", message: "Baseline lap time must be between 60 and 180 seconds." });
  }
  if (!Number.isFinite(inputs.pitLossSeconds) || inputs.pitLossSeconds < 5 || inputs.pitLossSeconds > 45) {
    issues.push({ field: "pitLossSeconds", message: "Pit loss must be between 5 and 45 seconds." });
  }
  if (
    !Number.isFinite(inputs.degradationSecondsPerLap) ||
    inputs.degradationSecondsPerLap < 0 ||
    inputs.degradationSecondsPerLap > 0.5
  ) {
    issues.push({ field: "degradationSecondsPerLap", message: "Degradation must be between 0 and 0.5 seconds per lap." });
  }
  if (!Number.isInteger(inputs.tyreAgeAtStart) || inputs.tyreAgeAtStart < 0 || inputs.tyreAgeAtStart > 30) {
    issues.push({ field: "tyreAgeAtStart", message: "Starting tyre age must be a whole number between 0 and 30." });
  }
  const unique = new Set(inputs.pitLaps);
  if (unique.size !== inputs.pitLaps.length) {
    issues.push({ field: "pitLaps", message: "Pit laps must not repeat." });
  }
  for (const lap of inputs.pitLaps) {
    if (!Number.isInteger(lap) || lap < 1 || lap >= inputs.totalLaps) {
      issues.push({ field: "pitLaps", message: `Pit lap ${lap} must be between 1 and ${inputs.totalLaps - 1}.` });
      break;
    }
  }
  return issues;
}

export function canonicalScenario(inputs: SimulationInputs): string {
  const ordered = {
    modelVersion: MODEL_VERSION,
    inputs: {
      totalLaps: inputs.totalLaps,
      baselineLapSeconds: inputs.baselineLapSeconds,
      pitLaps: [...inputs.pitLaps].sort((a, b) => a - b),
      pitLossSeconds: inputs.pitLossSeconds,
      degradationSecondsPerLap: inputs.degradationSecondsPerLap,
      tyreAgeAtStart: inputs.tyreAgeAtStart
    }
  };
  return JSON.stringify(ordered);
}

export async function scenarioHash(inputs: SimulationInputs): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalScenario(inputs));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
