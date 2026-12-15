import { describe, expect, it } from "vitest";
import { addDistance, compoundForLap, detectCorners, sectionOwnership, segmentSummary, timeAtProgress, tyreAgeForLap } from "@/analytics/telemetry";
import type { LocationPoint, Stint, TelemetrySample } from "@/domain/types";

const sample = (seconds: number, speedKph: number, brake = 0): TelemetrySample => ({
  date: new Date(seconds * 1000).toISOString(),
  seconds,
  speedKph,
  throttlePct: 100 - brake,
  brake,
  gear: 5,
  rpm: 10000,
  drs: 0
});

describe("telemetry distance integration", () => {
  it("integrates speed over time into metres", () => {
    const points = addDistance([sample(0, 36), sample(1, 72), sample(2, 108)]);
    expect(points[0].distanceM).toBe(0);
    expect(points[1].distanceM).toBeCloseTo(15, 5);
    expect(points[2].distanceM).toBeCloseTo(40, 5);
  });

  it("interpolates time at a distance progress", () => {
    const points = addDistance([sample(0, 36), sample(1, 72), sample(2, 108)]);
    expect(timeAtProgress(points, 0)).toBeCloseTo(0, 5);
    expect(timeAtProgress(points, 0.5)).toBeCloseTo(1.2, 5);
    expect(timeAtProgress(points, 1)).toBeCloseTo(2, 5);
  });

  it("reports no distance for empty or zero-speed samples", () => {
    expect(addDistance([])).toEqual([]);
    expect(timeAtProgress(addDistance([sample(0, 0), sample(1, 0)]), 0.5)).toBeNull();
  });
});

describe("strategy context", () => {
  const stints: Stint[] = [
    { stintNumber: 1, lapStart: 1, lapEnd: 10, compound: "MEDIUM", tyreAgeAtStart: 0 },
    { stintNumber: 2, lapStart: 11, lapEnd: 20, compound: "HARD", tyreAgeAtStart: 0 }
  ];

  it("computes tyre age from the stint start", () => {
    expect(tyreAgeForLap(stints, 1)).toBe(0);
    expect(tyreAgeForLap(stints, 10)).toBe(9);
    expect(tyreAgeForLap(stints, 15)).toBe(4);
    expect(tyreAgeForLap(stints, 30)).toBeNull();
  });

  it("returns the compound for the lap", () => {
    expect(compoundForLap(stints, 5)).toBe("MEDIUM");
    expect(compoundForLap(stints, 15)).toBe("HARD");
    expect(compoundForLap(stints, 25)).toBeNull();
  });

  it("summarises braking share in a segment", () => {
    const points = addDistance([sample(0, 36, 0), sample(1, 36, 100), sample(2, 36, 100), sample(3, 36, 0)]);
    const summary = segmentSummary(points, 0, 1);
    expect(summary.brakeSamplePct).toBeCloseTo(50, 5);
    expect(summary.averageSpeedKph).toBeCloseTo(36, 5);
    expect(summary.gear).toBe(5);
  });
});


describe("corner detection", () => {
  const square: LocationPoint[] = Array.from({ length: 120 }, (_, index) => {
    const side = Math.floor(index / 30);
    const within = index % 30;
    const position = within * 10;
    const coordinates = [
      [position, 0],
      [300, position],
      [300 - position, 300],
      [0, 300 - position]
    ][side];
    return { date: new Date(index * 1000).toISOString(), seconds: index, x: coordinates[0], y: coordinates[1], z: null };
  });

  it("detects the four corners of a synthetic square", () => {
    const corners = detectCorners(square);
    expect(corners.length).toBeGreaterThanOrEqual(4);
    expect(corners.every((corner) => corner.progress > 0 && corner.progress < 1)).toBe(true);
    expect(corners.map((corner) => corner.number)).toEqual(corners.map((_, index) => index + 1));
  });

  it("returns no corners for a straight line", () => {
    const straight = square.slice(0, 30);
    expect(detectCorners(straight)).toEqual([]);
  });
});


describe("section ownership", () => {
  const fast = [sample(0, 120), sample(1, 120), sample(2, 120), sample(3, 120)];
  const slow = [sample(0, 90), sample(1, 90), sample(2, 90), sample(3, 90), sample(4, 90)];

  it("assigns faster sections to the faster trace", () => {
    const sections = sectionOwnership(fast, slow, 10);
    expect(sections).toHaveLength(10);
    expect(sections.every((section) => section.owner === "a")).toBe(true);
  });

  it("marks identical traces as neutral", () => {
    const sections = sectionOwnership(fast, fast, 10);
    expect(sections.every((section) => section.owner === "neutral")).toBe(true);
  });
});
