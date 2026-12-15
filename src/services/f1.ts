import { ProviderError } from "@/lib/http";
import {
  getConstructorResults,
  getConstructorStandings,
  getDriverResults,
  getDriverStandings,
  getPitStops,
  getQualifyingResults,
  getRaceResults,
  getRaces,
  getSprintResults
} from "@/providers/jolpica";
import type { ConstructorStanding, DriverStanding, PitStop, QualifyingResult, Race, RaceResult } from "@/domain/types";

export interface SeasonOverview {
  season: number;
  races: Race[];
  completedRaces: Race[];
  latestRace: Race | null;
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  latestResults: RaceResult[];
  latestQualifying: QualifyingResult[];
}

export async function getSeasonOverview(season: number): Promise<SeasonOverview> {
  const [races, driverStandings, constructorStandings] = await Promise.all([
    getRaces(season),
    getDriverStandings(season),
    getConstructorStandings(season)
  ]);
  const cutoff = new Date();
  cutoff.setUTCHours(23, 59, 59, 999);
  const completedRaces = races.filter((race) => new Date(`${race.date}T23:59:59Z`) <= cutoff);
  const latestRace = completedRaces.at(-1) ?? null;
  const [latestResults, latestQualifying] = latestRace
    ? await Promise.all([
        getRaceResults(season, latestRace.round).catch(() => []),
        getQualifyingResults(season, latestRace.round).catch(() => [])
      ])
    : [[], []];
  return { season, races, completedRaces, latestRace, driverStandings, constructorStandings, latestResults, latestQualifying };
}

export interface RaceContext {
  race: Race;
  races: Race[];
  results: RaceResult[];
  qualifying: QualifyingResult[];
  sprint: RaceResult[];
  pitStops: PitStop[];
}

export async function getRaceContext(season: number, round: number | null): Promise<RaceContext> {
  const races = await getRaces(season);
  const race = (round ? races.find((item) => item.round === round) : undefined) ?? races.at(-1);
  if (!race) throw new ProviderError("No races were returned for this season.", { code: "NOT_FOUND", provider: "Jolpica" });
  const [results, qualifying, sprint, pitStops] = await Promise.all([
    getRaceResults(season, race.round).catch(() => []),
    getQualifyingResults(season, race.round).catch(() => []),
    getSprintResults(season, race.round).catch(() => []),
    getPitStops(season, race.round).catch(() => [])
  ]);
  return { race, races, results, qualifying, sprint, pitStops };
}

export async function getDriverContext(season: number, driverId: string | null) {
  const standings = await getDriverStandings(season);
  const selectedId = driverId ?? standings[0]?.driver.id ?? null;
  const selectedStanding = standings.find((standing) => standing.driver.id === selectedId) ?? standings[0] ?? null;
  const results = selectedStanding ? await getDriverResults(season, selectedStanding.driver.id) : [];
  return { standings, selectedStanding, results };
}

export async function getConstructorContext(season: number, constructorId: string | null) {
  const standings = await getConstructorStandings(season);
  const selected = standings.find((standing) => standing.constructor.id === constructorId) ?? standings[0] ?? null;
  const results = selected ? await getConstructorResults(season, selected.constructor.id) : [];
  return { standings, selected, results };
}

export function describeError(error: unknown): string {
  if (error instanceof ProviderError) {
    switch (error.code) {
      case "RATE_LIMITED":
        return "The data provider is throttling requests. Wait briefly and retry.";
      case "TIMEOUT":
        return "The data provider did not respond in time. Retry to continue.";
      case "NOT_FOUND":
        return "The provider returned no records for this selection.";
      case "VALIDATION":
        return "The provider response did not match the expected data contract.";
      default:
        return "The data provider is unavailable. Cached data may still be used where available.";
    }
  }
  return "An unexpected error occurred while loading this view.";
}
