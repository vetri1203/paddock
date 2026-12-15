import { z } from "zod";
import { fetchJson } from "@/lib/http";
import { parseLapDuration } from "@/lib/format";
import type {
  Circuit,
  Constructor,
  ConstructorStanding,
  Driver,
  DriverStanding,
  PitStop,
  QualifyingResult,
  Race,
  RaceResult
} from "@/domain/types";

const BASE = "https://api.jolpi.ca/ergast/f1";
const REVALIDATE = 60 * 60;
const MIN_INTERVAL_MS = 280;

const optionalText = z.union([z.string(), z.null()]).optional().transform((value) => value ?? null);
const requiredText = z.string();
const numberish = z
  .union([z.string(), z.number()])
  .transform((value) => Number(value))
  .refine(Number.isFinite, "expected a finite number");
const optionalNumberish = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const CircuitSchema = z
  .object({
    circuitId: requiredText,
    circuitName: requiredText,
    url: optionalText,
    Location: z
      .object({
        lat: optionalText,
        long: optionalText,
        locality: optionalText,
        country: optionalText
      })
      .optional()
  })
  .transform<Circuit>((value) => ({
    id: value.circuitId,
    name: value.circuitName,
    url: value.url,
    locality: value.Location?.locality ?? null,
    country: value.Location?.country ?? null,
    latitude: value.Location?.lat ? Number(value.Location.lat) : null,
    longitude: value.Location?.long ? Number(value.Location.long) : null
  }));

const DriverSchema = z
  .object({
    driverId: requiredText,
    permanentNumber: optionalText,
    code: optionalText,
    givenName: requiredText,
    familyName: requiredText,
    dateOfBirth: optionalText,
    nationality: optionalText,
    url: optionalText
  })
  .transform<Driver>((value) => ({
    id: value.driverId,
    code: value.code,
    number: value.permanentNumber ? Number(value.permanentNumber) : null,
    firstName: value.givenName,
    lastName: value.familyName,
    fullName: `${value.givenName} ${value.familyName}`,
    nationality: value.nationality,
    dateOfBirth: value.dateOfBirth,
    url: value.url
  }));

const ConstructorSchema = z
  .object({
    constructorId: requiredText,
    name: requiredText,
    nationality: optionalText,
    url: optionalText
  })
  .transform<Constructor>((value) => ({
    id: value.constructorId,
    name: value.name,
    nationality: value.nationality,
    url: value.url
  }));

const RaceSchema = z
  .object({
    season: numberish,
    round: numberish,
    raceName: requiredText,
    date: requiredText,
    time: optionalText,
    url: optionalText,
    Circuit: CircuitSchema
  })
  .transform<Race>((value) => ({
    season: value.season,
    round: value.round,
    name: value.raceName,
    date: value.date,
    time: value.time,
    url: value.url,
    circuit: value.Circuit
  }));

const DriverStandingSchema = z
  .object({
    position: optionalNumberish,
    points: numberish,
    wins: numberish,
    Driver: DriverSchema,
    Constructors: z.array(ConstructorSchema).optional().default([])
  })
  .transform<DriverStanding>((value) => ({
    position: value.position,
    points: value.points,
    wins: value.wins,
    driver: value.Driver,
    constructors: value.Constructors
  }));

const ConstructorStandingSchema = z
  .object({
    position: optionalNumberish,
    points: numberish,
    wins: numberish,
    Constructor: ConstructorSchema
  })
  .transform<ConstructorStanding>((value) => ({
    position: value.position,
    points: value.points,
    wins: value.wins,
    constructor: value.Constructor
  }));

const ResultSchema = z
  .object({
    position: optionalNumberish,
    positionText: requiredText,
    points: numberish,
    grid: optionalNumberish,
    laps: optionalNumberish,
    status: requiredText,
    Time: z.object({ time: optionalText }).optional(),
    FastestLap: z
      .object({
        rank: optionalNumberish,
        Time: z.object({ time: optionalText }).optional()
      })
      .optional(),
    Driver: DriverSchema,
    Constructor: ConstructorSchema.optional()
  })
  .transform<RaceResult>((value) => ({
    season: null,
    round: null,
    raceName: null,
    raceDate: null,
    position: value.position,
    positionText: value.positionText,
    points: value.points,
    grid: value.grid,
    laps: value.laps,
    status: value.status,
    timeText: value.Time?.time ?? null,
    fastestLapRank: value.FastestLap?.rank ?? null,
    fastestLapTimeSeconds: parseLapDuration(value.FastestLap?.Time?.time),
    driver: value.Driver,
    constructor: value.Constructor ?? null
  }));

const QualifyingSchema = z
  .object({
    position: optionalNumberish,
    Driver: DriverSchema,
    Constructor: ConstructorSchema.optional(),
    Q1: optionalText,
    Q2: optionalText,
    Q3: optionalText
  })
  .transform<QualifyingResult>((value) => ({
    season: null,
    round: null,
    position: value.position,
    driver: value.Driver,
    constructor: value.Constructor ?? null,
    q1Seconds: parseLapDuration(value.Q1),
    q2Seconds: parseLapDuration(value.Q2),
    q3Seconds: parseLapDuration(value.Q3)
  }));

const PitStopSchema = z
  .object({
    driverId: requiredText,
    lap: optionalText,
    stop: optionalText,
    time: optionalText,
    duration: optionalText
  })
  .transform<PitStop>((value) => ({
    driverId: value.driverId,
    lap: value.lap ? Number(value.lap) : null,
    stop: value.stop ? Number(value.stop) : null,
    timeText: value.time,
    durationSeconds: parseLapDuration(value.duration),
    durationKind: "provider_composite" as const
  }));

const RacesResponse = z
  .object({
    MRData: z.object({
      total: numberish.optional(),
      RaceTable: z.object({ Races: z.array(RaceSchema) })
    })
  })
  .transform((value) => value.MRData.RaceTable.Races);

const ResultsResponse = z
  .object({
    MRData: z.object({
      total: numberish.optional(),
      RaceTable: z.object({
        Races: z.array(
          z.object({
            season: numberish,
            round: numberish,
            raceName: z.string(),
            date: z.string(),
            Results: z.array(ResultSchema).optional().default([])
          })
        )
      })
    })
  })
  .transform((value) => ({
    items: value.MRData.RaceTable.Races.flatMap((race) =>
      race.Results.map((result) => ({
        ...result,
        season: race.season,
        round: race.round,
        raceName: race.raceName,
        raceDate: race.date
      }))
    ),
    total: Number(value.MRData.total ?? 0)
  }));

const SprintResponse = z
  .object({
    MRData: z.object({
      RaceTable: z.object({
        Races: z.array(
          z.object({
            season: numberish,
            round: numberish,
            raceName: z.string(),
            date: z.string(),
            SprintResults: z.array(ResultSchema).optional().default([])
          })
        )
      })
    })
  })
  .transform((value) =>
    value.MRData.RaceTable.Races.flatMap((race) =>
      race.SprintResults.map((result) => ({
        ...result,
        season: race.season,
        round: race.round,
        raceName: race.raceName,
        raceDate: race.date
      }))
    )
  );

const QualifyingResponse = z
  .object({
    MRData: z.object({
      RaceTable: z.object({
        Races: z.array(
          z.object({
            season: numberish,
            round: numberish,
            QualifyingResults: z.array(QualifyingSchema).optional().default([])
          })
        )
      })
    })
  })
  .transform((value) =>
    value.MRData.RaceTable.Races.flatMap((race) =>
      race.QualifyingResults.map((result) => ({ ...result, season: race.season, round: race.round }))
    )
  );

const PitStopResponse = z
  .object({
    MRData: z.object({
      RaceTable: z.object({
        Races: z.array(z.object({ PitStops: z.array(PitStopSchema).optional().default([]) }))
      })
    })
  })
  .transform((value) => value.MRData.RaceTable.Races.flatMap((race) => race.PitStops));

const DriverStandingsResponse = z
  .object({
    MRData: z.object({
      StandingsTable: z.object({
        StandingsLists: z
          .array(z.object({ DriverStandings: z.array(DriverStandingSchema).optional().default([]) }))
          .default([])
      })
    })
  })
  .transform((value) => value.MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? []);

const ConstructorStandingsResponse = z
  .object({
    MRData: z.object({
      StandingsTable: z.object({
        StandingsLists: z
          .array(z.object({ ConstructorStandings: z.array(ConstructorStandingSchema).optional().default([]) }))
          .default([])
      })
    })
  })
  .transform((value) => value.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? []);

async function request<S extends z.ZodTypeAny>(path: string, schema: S): Promise<z.output<S>> {
  return fetchJson(`${BASE}${path}`, schema, {
    provider: "Jolpica",
    revalidate: REVALIDATE,
    minimumIntervalMs: MIN_INTERVAL_MS
  });
}

export async function getRaces(season: number): Promise<Race[]> {
  return request(`/${season}/races.json?limit=100`, RacesResponse);
}

export async function getDriverStandings(season: number): Promise<DriverStanding[]> {
  return request(`/${season}/driverstandings.json?limit=100`, DriverStandingsResponse);
}

export async function getConstructorStandings(season: number): Promise<ConstructorStanding[]> {
  return request(`/${season}/constructorstandings.json?limit=100`, ConstructorStandingsResponse);
}

export async function getRaceResults(season: number, round: number): Promise<RaceResult[]> {
  const result = await request(`/${season}/${round}/results.json?limit=100`, ResultsResponse);
  return result.items;
}

export async function getSprintResults(season: number, round: number): Promise<RaceResult[]> {
  return request(`/${season}/${round}/sprint.json?limit=100`, SprintResponse);
}

export async function getQualifyingResults(season: number, round: number): Promise<QualifyingResult[]> {
  return request(`/${season}/${round}/qualifying.json?limit=100`, QualifyingResponse);
}

export async function getPitStops(season: number, round: number): Promise<PitStop[]> {
  return request(`/${season}/${round}/pitstops.json?limit=100`, PitStopResponse);
}

export async function getDriverResults(season: number, driverId: string): Promise<RaceResult[]> {
  const result = await request(`/${season}/drivers/${driverId}/results.json?limit=100`, ResultsResponse);
  return result.items;
}

export async function getConstructorResults(season: number, constructorId: string): Promise<RaceResult[]> {
  const all: RaceResult[] = [];
  let offset = 0;
  for (let page = 0; page < 6; page += 1) {
    const result = await request(
      `/${season}/constructors/${constructorId}/results.json?limit=100&offset=${offset}`,
      ResultsResponse
    );
    all.push(...result.items);
    offset += 100;
    if (offset >= result.total || result.items.length === 0) break;
  }
  return all;
}

export async function getCircuitRaces(circuitId: string): Promise<Race[]> {
  return request(`/circuits/${circuitId}/races.json?limit=100`, RacesResponse);
}
