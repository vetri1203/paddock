import { describe, expect, it } from "vitest";
import { median, medianAbsoluteDeviation, paceSummary, pointsProgression, positionsGained } from "@/analytics/pace";
import type { OpenF1Lap, RaceResult } from "@/domain/types";

const lap = (n: number, duration: number | null, pitOut = false): OpenF1Lap => ({
  lapNumber: n,
  dateStart: null,
  lapSeconds: duration,
  sector1: null,
  sector2: null,
  sector3: null,
  speedTrap: null,
  pitOut
});

const result = (round: number, points: number): RaceResult => ({
  season: 2025,
  round,
  raceName: "Test Grand Prix",
  raceDate: "2025-01-01",
  position: 1,
  positionText: "1",
  points,
  grid: 1,
  laps: 57,
  status: "Finished",
  timeText: null,
  fastestLapRank: null,
  fastestLapTimeSeconds: null,
  driver: {
    id: "d",
    code: "D",
    number: 1,
    firstName: "Test",
    lastName: "Driver",
    fullName: "Test Driver",
    nationality: null,
    dateOfBirth: null,
    url: null
  },
  constructor: null
});

describe("descriptive statistics", () => {
  it("computes the median for odd and even samples", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("computes median absolute deviation", () => {
    expect(medianAbsoluteDeviation([1, 2, 3, 4, 5])).toBe(1);
  });
});

describe("pace summary", () => {
  it("excludes pit-out laps and incomplete laps", () => {
    const laps = [lap(1, 90), lap(2, 91), lap(3, null), lap(4, 92, true), lap(5, 93), lap(6, 94), lap(7, 95), lap(8, 96)];
    const summary = paceSummary(laps, { excludeFirstLap: true });
    expect(summary.sampleSize).toBe(5);
    expect(summary.medianSeconds).toBe(94);
    expect(summary.limitations).toContain("track-status filtering unavailable");
  });

  it("returns a null median when the sample is under five", () => {
    const laps = [lap(2, 90), lap(3, 91), lap(4, 92), lap(5, 93)];
    const summary = paceSummary(laps, { excludeFirstLap: false });
    expect(summary.medianSeconds).toBeNull();
    expect(summary.sampleSize).toBe(4);
    expect(summary.limitations).toContain("insufficient sample (minimum 5 clean laps)");
  });
});

describe("results metrics", () => {
  it("computes positions gained and ignores pit-lane starts", () => {
    expect(positionsGained({ grid: 5, position: 3, positionText: "3", status: "Finished" })).toBe(2);
    expect(positionsGained({ grid: 0, position: 3, positionText: "3", status: "Finished" })).toBeNull();
    expect(positionsGained({ grid: 5, position: null, positionText: "R", status: "Retired" })).toBeNull();
  });

  it("builds a cumulative points progression by round", () => {
    const progression = pointsProgression([result(1, 25), result(2, 18), result(2, 0), result(3, 15)]);
    expect(progression).toEqual([
      { round: 1, points: 25 },
      { round: 2, points: 43 },
      { round: 3, points: 58 }
    ]);
  });
});
