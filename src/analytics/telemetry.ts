import type { LocationPoint, Stint, TelemetrySample } from "@/domain/types";

export interface DistancePoint extends TelemetrySample {
  distanceM: number;
}

/** Estimate travelled distance by integrating speed over sample timestamps. */
export function addDistance(samples: TelemetrySample[]): DistancePoint[] {
  const points: DistancePoint[] = [];
  let distance = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    if (index > 0) {
      const previous = samples[index - 1];
      const dt = sample.seconds - previous.seconds;
      const v1 = previous.speedKph;
      const v2 = sample.speedKph;
      if (dt > 0 && dt < 5 && v1 !== null && v2 !== null) {
        distance += ((v1 + v2) / 2 / 3.6) * dt;
      }
    }
    points.push({ ...sample, distanceM: distance });
  }
  return points;
}

export function totalDistance(points: DistancePoint[]): number {
  return points.length ? points[points.length - 1].distanceM : 0;
}

export function progressOf(point: DistancePoint, total: number): number {
  return total > 0 ? point.distanceM / total : 0;
}

/** Interpolate elapsed time at a fraction of the estimated lap distance. */
export function timeAtProgress(points: DistancePoint[], progress: number): number | null {
  const total = totalDistance(points);
  if (total <= 0) return null;
  const target = Math.min(1, Math.max(0, progress)) * total;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (current.distanceM >= target) {
      const span = current.distanceM - previous.distanceM;
      if (span <= 0) return current.seconds;
      const ratio = (target - previous.distanceM) / span;
      return previous.seconds + ratio * (current.seconds - previous.seconds);
    }
  }
  return points[points.length - 1].seconds;
}

export interface SegmentSummary {
  fromPct: number;
  toPct: number;
  averageSpeedKph: number | null;
  averageThrottlePct: number | null;
  brakeSamplePct: number | null;
  gear: number | null;
  elapsedSeconds: number | null;
}

export function segmentSummary(points: DistancePoint[], fromPct: number, toPct: number): SegmentSummary {
  const total = totalDistance(points);
  const inside = points.filter((point) => {
    const progress = progressOf(point, total);
    return progress >= fromPct && progress <= toPct;
  });
  const speeds = inside.map((point) => point.speedKph).filter((value): value is number => value !== null);
  const throttles = inside.map((point) => point.throttlePct).filter((value): value is number => value !== null);
  const brakes = inside.map((point) => point.brake).filter((value): value is number => value !== null);
  const gears = inside.map((point) => point.gear).filter((value): value is number => value !== null);
  const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
  const gearCounts = new Map<number, number>();
  for (const gear of gears) gearCounts.set(gear, (gearCounts.get(gear) ?? 0) + 1);
  const gear = [...gearCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    fromPct,
    toPct,
    averageSpeedKph: average(speeds),
    averageThrottlePct: average(throttles),
    brakeSamplePct: brakes.length ? (brakes.filter((value) => value >= 50).length / brakes.length) * 100 : null,
    gear,
    elapsedSeconds: timeAtProgress(points, toPct)
  };
}

export function tyreAgeForLap(stints: Stint[], lapNumber: number): number | null {
  const stint = stints.find((item) => lapNumber >= item.lapStart && lapNumber <= item.lapEnd);
  if (!stint) return null;
  return (stint.tyreAgeAtStart ?? 0) + (lapNumber - stint.lapStart);
}

export function compoundForLap(stints: Stint[], lapNumber: number): string | null {
  return stints.find((item) => lapNumber >= item.lapStart && lapNumber <= item.lapEnd)?.compound ?? null;
}


export interface DetectedCorner {
  number: number;
  progress: number;
  x: number;
  y: number;
}

/**
 * Detect corner-like curvature peaks from a lap's location trace.
 * These are geometric detections, not official FIA corner numbers.
 */
export function detectCorners(location: LocationPoint[], maxCorners = 20): DetectedCorner[] {
  const source = location
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
    .sort((a, b) => a.seconds - b.seconds);
  if (source.length < 30) return [];

  const stride = Math.max(1, Math.floor(source.length / 420));
  const sampled = source.filter((_, index) => index % stride === 0);
  if (sampled.length < 30) return [];

  const smooth = sampled.map((point, index) => {
    const from = Math.max(0, index - 1);
    const to = Math.min(sampled.length - 1, index + 1);
    let x = 0;
    let y = 0;
    for (let cursor = from; cursor <= to; cursor += 1) {
      x += sampled[cursor].x;
      y += sampled[cursor].y;
    }
    const count = to - from + 1;
    return { ...point, x: x / count, y: y / count };
  });

  const distances: number[] = [0];
  for (let index = 1; index < smooth.length; index += 1) {
    distances.push(distances[index - 1] + Math.hypot(smooth[index].x - smooth[index - 1].x, smooth[index].y - smooth[index - 1].y));
  }
  const total = distances[distances.length - 1];
  if (total <= 0) return [];

  const window = 3;
  const candidates: Array<{ index: number; curvature: number; progress: number }> = [];
  for (let index = window; index < smooth.length - window; index += 1) {
    const a = smooth[index - window];
    const b = smooth[index];
    const c = smooth[index + window];
    const v1 = { x: b.x - a.x, y: b.y - a.y };
    const v2 = { x: c.x - b.x, y: c.y - b.y };
    const len1 = Math.hypot(v1.x, v1.y);
    const len2 = Math.hypot(v2.x, v2.y);
    if (len1 < 1e-6 || len2 < 1e-6) continue;
    const cross = v1.x * v2.y - v1.y * v2.x;
    const dot = v1.x * v2.x + v1.y * v2.y;
    const angle = Math.abs(Math.atan2(cross, dot));
    const curvature = angle / (len1 + len2);
    const progress = distances[index] / total;
    if (progress > 0.015 && progress < 0.985) candidates.push({ index, curvature, progress });
  }
  if (candidates.length === 0) return [];

  const maxCurvature = Math.max(...candidates.map((candidate) => candidate.curvature));
  if (maxCurvature < 1e-4) return [];
  const localMaxima = candidates.filter((candidate, index) => {
    if (candidate.curvature < maxCurvature * 0.055) return false;
    const previous = candidates[index - 1];
    const next = candidates[index + 1];
    return (!previous || candidate.curvature >= previous.curvature) && (!next || candidate.curvature >= next.curvature);
  });

  const pool = localMaxima.length >= 5 ? localMaxima : candidates;
  const chosen: Array<{ index: number; curvature: number; progress: number }> = [];
  for (const candidate of [...pool].sort((a, b) => a.progress - b.progress)) {
    const existing = chosen[chosen.length - 1];
    if (existing && Math.abs(existing.progress - candidate.progress) <= 0.012) {
      if (candidate.curvature > existing.curvature) chosen[chosen.length - 1] = candidate;
      continue;
    }
    chosen.push(candidate);
    if (chosen.length >= maxCorners) break;
  }
  chosen.sort((a, b) => a.progress - b.progress);

  return chosen.map((corner, index) => ({
    number: index + 1,
    progress: corner.progress,
    x: smooth[corner.index].x,
    y: smooth[corner.index].y
  }));
}


export interface SectionOwnership {
  index: number;
  fromPct: number;
  toPct: number;
  deltaSeconds: number | null;
  owner: "a" | "b" | "neutral";
}

/** Compare time spent in equal-distance sections between two drivers. */
export function sectionOwnership(
  samplesA: TelemetrySample[],
  samplesB: TelemetrySample[],
  count = 20
): SectionOwnership[] {
  const distanceA = addDistance(samplesA);
  const distanceB = addDistance(samplesB);
  return Array.from({ length: count }, (_, index) => {
    const fromPct = index / count;
    const toPct = (index + 1) / count;
    const aFrom = timeAtProgress(distanceA, fromPct);
    const aTo = timeAtProgress(distanceA, toPct);
    const bFrom = timeAtProgress(distanceB, fromPct);
    const bTo = timeAtProgress(distanceB, toPct);
    const deltaSeconds =
      aFrom !== null && aTo !== null && bFrom !== null && bTo !== null
        ? (aTo - aFrom) - (bTo - bFrom)
        : null;
    const owner: SectionOwnership["owner"] =
      deltaSeconds === null || Math.abs(deltaSeconds) < 0.02 ? "neutral" : deltaSeconds < 0 ? "a" : "b";
    return { index, fromPct, toPct, deltaSeconds, owner };
  });
}


export interface MultiSectionOwnership {
  index: number;
  fromPct: number;
  toPct: number;
  times: Array<number | null>;
  owner: number | null;
  gapSeconds: number | null;
}

/** Compare time spent in equal-distance sections across up to six drivers. */
export function multiSectionOwnership(allSamples: TelemetrySample[][], count = 20): MultiSectionOwnership[] {
  const distances = allSamples.map((samples) => addDistance(samples));
  return Array.from({ length: count }, (_, index) => {
    const fromPct = index / count;
    const toPct = (index + 1) / count;
    const times = distances.map((points) => {
      const from = timeAtProgress(points, fromPct);
      const to = timeAtProgress(points, toPct);
      return from !== null && to !== null ? to - from : null;
    });
    const ranked = times
      .map((value, driverIndex) => ({ value, driverIndex }))
      .filter((entry): entry is { value: number; driverIndex: number } => entry.value !== null)
      .sort((a, b) => a.value - b.value);
    const best = ranked[0];
    const second = ranked[1];
    const gap = best && second ? second.value - best.value : null;
    return {
      index,
      fromPct,
      toPct,
      times,
      owner: best ? best.driverIndex : null,
      gapSeconds: gap
    };
  });
}
