import { describe, expect, it } from "vitest";
import { canonicalScenario, scenarioHash, validateInputs, type SimulationInputs } from "@/simulation/inputs";
import { compareScenarios, simulate } from "@/simulation/model";

const base: SimulationInputs = {
  totalLaps: 10,
  baselineLapSeconds: 90,
  pitLaps: [5],
  pitLossSeconds: 20,
  degradationSecondsPerLap: 0.1,
  tyreAgeAtStart: 0
};

describe("simulation model v1", () => {
  it("reproduces the documented worked example", () => {
    const result = simulate(base);
    expect(result.totalTimeSeconds).toBeCloseTo(922, 6);
    expect(result.pitCount).toBe(1);
    expect(result.lapTimesSeconds).toHaveLength(10);
    expect(result.valueKind).toBe("simulated");
  });

  it("reproduces the no-stop comparison", () => {
    const noStop = simulate({ ...base, pitLaps: [] });
    expect(noStop.totalTimeSeconds).toBeCloseTo(904.5, 6);
    expect(compareScenarios(noStop, simulate(base))).toBeCloseTo(17.5, 6);
  });

  it("is deterministic for identical inputs", () => {
    const a = simulate(base);
    const b = simulate(base);
    expect(a).toEqual(b);
  });

  it("rejects out-of-range inputs", () => {
    expect(() => simulate({ ...base, totalLaps: 2 })).toThrow();
    expect(() => simulate({ ...base, pitLaps: [10] })).toThrow();
    expect(validateInputs({ ...base, pitLaps: [5, 5] })).toContainEqual(
      expect.objectContaining({ field: "pitLaps" })
    );
  });

  it("handles a pit stop on the first and penultimate lap", () => {
    expect(() => simulate({ ...base, pitLaps: [1] })).not.toThrow();
    expect(() => simulate({ ...base, pitLaps: [9] })).not.toThrow();
  });

  it("produces a stable canonical scenario and hash", async () => {
    const canonical = canonicalScenario({ ...base, pitLaps: [7, 3] });
    expect(canonical).toContain('"pitLaps":[3,7]');
    const hashA = await scenarioHash({ ...base, pitLaps: [7, 3] });
    const hashB = await scenarioHash({ ...base, pitLaps: [3, 7] });
    expect(hashA).toBe(hashB);
    expect(hashA).toHaveLength(64);
  });
});
