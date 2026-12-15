import type { OpenF1Lap, QualifyingResult, RaceResult } from "@/domain/types";

export interface PaceSummary {
  medianSeconds: number | null;
  madSeconds: number | null;
  bestSeconds: number | null;
  sampleSize: number;
  limitations: string[];
}

export function median(values: number[]): number | null {
  const clean = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (clean.length === 0) return null;
  const middle = Math.floor(clean.length / 2);
  return clean.length % 2 === 0 ? (clean[middle - 1] + clean[middle]) / 2 : clean[middle];
}

export function medianAbsoluteDeviation(values: number[]): number | null {
  const centre = median(values);
  if (centre === null) return null;
  return median(values.map((value) => Math.abs(value - centre)));
}

export interface CleanLapResult {
  laps: OpenF1Lap[];
  excludedPitOut: number;
  excludedIncomplete: number;
  limitations: string[];
}

/**
 * Clean-lap filter for OpenF1 lap data.
 * Pit-in laps cannot be identified reliably without pit records, so this function
 * only excludes pit-out laps and incomplete laps. The limitation is propagated.
 */
export function cleanLaps(laps: OpenF1Lap[], options: { excludeFirstLap: boolean }): CleanLapResult {
  let excludedPitOut = 0;
  let excludedIncomplete = 0;
  const limitations: string[] = ["pit-in laps not fully excluded", "track-status filtering unavailable"];

  const clean = laps.filter((lap) => {
    if (lap.lapSeconds === null || !Number.isFinite(lap.lapSeconds)) {
      excludedIncomplete += 1;
      return false;
    }
    if (lap.pitOut) {
      excludedPitOut += 1;
      return false;
    }
    if (options.excludeFirstLap && lap.lapNumber === 1) return false;
    return true;
  });

  return { laps: clean, excludedPitOut, excludedIncomplete, limitations };
}

export function paceSummary(laps: OpenF1Lap[], options: { excludeFirstLap: boolean }): PaceSummary {
  const result = cleanLaps(laps, options);
  const durations = result.laps
    .map((lap) => lap.lapSeconds)
    .filter((value): value is number => value !== null && Number.isFinite(value));

  if (durations.length < 5) {
    return {
      medianSeconds: null,
      madSeconds: null,
      bestSeconds: durations.length ? Math.min(...durations) : null,
      sampleSize: durations.length,
      limitations: [...result.limitations, "insufficient sample (minimum 5 clean laps)"]
    };
  }

  return {
    medianSeconds: median(durations),
    madSeconds: medianAbsoluteDeviation(durations),
    bestSeconds: Math.min(...durations),
    sampleSize: durations.length,
    limitations: result.limitations
  };
}

export function paceDelta(a: PaceSummary, b: PaceSummary): number | null {
  if (a.medianSeconds === null || b.medianSeconds === null) return null;
  return a.medianSeconds - b.medianSeconds;
}

export function positionsGained(result: Pick<RaceResult, "grid" | "position" | "positionText" | "status">): number | null {
  if (result.grid === null || result.grid <= 0) return null;
  if (result.position === null) return null;
  if (result.status === "Disqualified" || /^[DNS]$/.test(result.positionText)) return null;
  return result.grid - result.position;
}

export interface ProgressionPoint {
  round: number;
  points: number;
}

export function pointsProgression(results: RaceResult[]): ProgressionPoint[] {
  const byRound = new Map<number, number>();
  for (const result of results) {
    if (result.round === null) continue;
    byRound.set(result.round, (byRound.get(result.round) ?? 0) + result.points);
  }
  let total = 0;
  return [...byRound.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, points]) => {
      total += points;
      return { round, points: Number(total.toFixed(2)) };
    });
}

export function bestQualifyingLap(result: QualifyingResult): number | null {
  const values = [result.q1Seconds, result.q2Seconds, result.q3Seconds].filter(
    (value): value is number => value !== null && Number.isFinite(value)
  );
  return values.length ? Math.min(...values) : null;
}

export interface HeadToHead {
  aWins: number;
  bWins: number;
  ties: number;
  comparableSessions: number;
}

export function qualifyingHeadToHead(a: QualifyingResult[], b: QualifyingResult[]): HeadToHead {
  const bByRound = new Map<number, QualifyingResult>();
  for (const result of b) {
    if (result.round !== null) bByRound.set(result.round, result);
  }
  let aWins = 0;
  let bWins = 0;
  let ties = 0;
  let comparableSessions = 0;
  for (const result of a) {
    if (result.round === null) continue;
    const rival = bByRound.get(result.round);
    if (!rival) continue;
    const aLap = bestQualifyingLap(result);
    const bLap = bestQualifyingLap(rival);
    if (aLap === null || bLap === null) continue;
    comparableSessions += 1;
    if (aLap < bLap) aWins += 1;
    else if (bLap < aLap) bWins += 1;
    else ties += 1;
  }
  return { aWins, bWins, ties, comparableSessions };
}
