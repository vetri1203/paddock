import { z } from "zod";
import { fetchJson } from "@/lib/http";
import type {
  OpenF1Driver,
  OpenF1Lap,
  LocationPoint,
  OpenF1PitStop,
  OpenF1Session,
  Stint,
  TelemetrySample,
  WeatherSample
} from "@/domain/types";

const BASE = "https://api.openf1.org/v1";
const REVALIDATE = 60 * 60 * 24;
const MIN_INTERVAL_MS = 360;

const optionalNumber = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });
const optionalText = z.union([z.string(), z.null()]).optional().transform((value) => value ?? null);

const SessionSchema = z
  .object({
    session_key: z.number(),
    meeting_key: z.number(),
    session_name: z.string(),
    session_type: z.string(),
    date_start: optionalText,
    date_end: optionalText,
    year: z.number(),
    circuit_short_name: optionalText,
    country_name: optionalText,
    location: optionalText,
    is_cancelled: z.boolean().optional().default(false)
  })
  .transform<OpenF1Session>((value) => ({
    sessionKey: value.session_key,
    meetingKey: value.meeting_key,
    name: value.session_name,
    type: value.session_type,
    dateStart: value.date_start,
    dateEnd: value.date_end,
    year: value.year,
    circuitName: value.circuit_short_name ?? "Unknown circuit",
    country: value.country_name ?? "Unknown country",
    location: value.location ?? "Unknown location",
    cancelled: value.is_cancelled
  }));

const DriverSchema = z
  .object({
    driver_number: z.number(),
    name_acronym: z.string(),
    full_name: z.string(),
    team_name: z.string(),
    team_colour: optionalText,
    country_code: optionalText
  })
  .transform<OpenF1Driver>((value) => ({
    number: value.driver_number,
    code: value.name_acronym,
    fullName: value.full_name,
    team: value.team_name,
    teamColour: value.team_colour,
    countryCode: value.country_code
  }));

const LapSchema = z
  .object({
    lap_number: z.number(),
    date_start: optionalText,
    lap_duration: optionalNumber,
    duration_sector_1: optionalNumber,
    duration_sector_2: optionalNumber,
    duration_sector_3: optionalNumber,
    st_speed: optionalNumber,
    is_pit_out_lap: z.boolean().optional().default(false)
  })
  .transform<OpenF1Lap>((value) => ({
    lapNumber: value.lap_number,
    dateStart: value.date_start,
    lapSeconds: value.lap_duration,
    sector1: value.duration_sector_1,
    sector2: value.duration_sector_2,
    sector3: value.duration_sector_3,
    speedTrap: value.st_speed,
    pitOut: value.is_pit_out_lap
  }));

const CarDataSchema = z
  .object({
    date: z.string(),
    speed: optionalNumber,
    throttle: optionalNumber,
    brake: optionalNumber,
    n_gear: optionalNumber,
    rpm: optionalNumber,
    drs: optionalNumber
  })
  .transform<TelemetrySample>((value) => ({
    date: value.date,
    seconds: 0,
    speedKph: value.speed,
    throttlePct: value.throttle,
    brake: value.brake,
    gear: value.n_gear,
    rpm: value.rpm,
    drs: value.drs
  }));

const LocationSchema = z
  .object({
    date: z.string(),
    x: z.number(),
    y: z.number(),
    z: optionalNumber
  })
  .transform<LocationPoint>((value) => ({
    date: value.date,
    seconds: 0,
    x: value.x,
    y: value.y,
    z: value.z
  }));

const StintSchema = z
  .object({
    stint_number: z.number(),
    lap_start: z.number(),
    lap_end: z.number(),
    compound: optionalText,
    tyre_age_at_start: optionalNumber
  })
  .transform<Stint>((value) => ({
    stintNumber: value.stint_number,
    lapStart: value.lap_start,
    lapEnd: value.lap_end,
    compound: value.compound ?? "UNKNOWN",
    tyreAgeAtStart: value.tyre_age_at_start
  }));

const PitSchema = z
  .object({
    date: optionalText,
    lap_number: optionalNumber,
    stop_duration: optionalNumber,
    lane_duration: optionalNumber,
    pit_duration: optionalNumber
  })
  .transform<OpenF1PitStop>((value) => ({
    lap: value.lap_number,
    date: value.date,
    stopDurationSeconds: value.stop_duration,
    laneDurationSeconds: value.lane_duration,
    pitDurationSeconds: value.pit_duration
  }));

const WeatherSchema = z
  .object({
    date: z.string(),
    air_temperature: optionalNumber,
    track_temperature: optionalNumber,
    humidity: optionalNumber,
    rainfall: optionalNumber,
    wind_speed: optionalNumber
  })
  .transform<WeatherSample>((value) => ({
    date: value.date,
    airTemperatureC: value.air_temperature,
    trackTemperatureC: value.track_temperature,
    humidityPct: value.humidity,
    rainfall: value.rainfall,
    windSpeed: value.wind_speed
  }));

async function request<S extends z.ZodTypeAny>(path: string, schema: S): Promise<z.output<S>> {
  return fetchJson(`${BASE}${path}`, schema, {
    provider: "OpenF1",
    revalidate: REVALIDATE,
    minimumIntervalMs: MIN_INTERVAL_MS,
    allowNotFound: true
  });
}

export async function getSessions(year: number): Promise<OpenF1Session[]> {
  const sessions = await request(`/sessions?year=${year}`, z.array(SessionSchema));
  return sessions.sort((a, b) => (a.dateStart ?? "").localeCompare(b.dateStart ?? ""));
}

export async function getSession(sessionKey: number): Promise<OpenF1Session | null> {
  const sessions = await request(`/sessions?session_key=${sessionKey}`, z.array(SessionSchema));
  return sessions[0] ?? null;
}

export async function getDrivers(sessionKey: number): Promise<OpenF1Driver[]> {
  const drivers = await request(`/drivers?session_key=${sessionKey}`, z.array(DriverSchema));
  return drivers.sort((a, b) => a.number - b.number);
}

export async function getLaps(sessionKey: number, driverNumber: number): Promise<OpenF1Lap[]> {
  const laps = await request(
    `/laps?session_key=${sessionKey}&driver_number=${driverNumber}`,
    z.array(LapSchema)
  );
  return laps.sort((a, b) => a.lapNumber - b.lapNumber);
}

export async function getStints(sessionKey: number, driverNumber: number): Promise<Stint[]> {
  const stints = await request(
    `/stints?session_key=${sessionKey}&driver_number=${driverNumber}`,
    z.array(StintSchema)
  );
  return stints.sort((a, b) => a.stintNumber - b.stintNumber);
}

export async function getPitStops(sessionKey: number, driverNumber: number): Promise<OpenF1PitStop[]> {
  const stops = await request(
    `/pit?session_key=${sessionKey}&driver_number=${driverNumber}`,
    z.array(PitSchema)
  );
  return stops.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
}

export async function getWeather(sessionKey: number): Promise<WeatherSample[]> {
  return request(`/weather?session_key=${sessionKey}`, z.array(WeatherSchema));
}

export async function getCarData(
  sessionKey: number,
  driverNumber: number,
  startIso: string,
  endIso: string,
  originIso: string = startIso
): Promise<TelemetrySample[]> {
  const query =
    `session_key=${sessionKey}&driver_number=${driverNumber}` +
    `&date>=${encodeURIComponent(startIso)}&date<=${encodeURIComponent(endIso)}`;
  const samples = await request(`/car_data?${query}`, z.array(CarDataSchema));
  if (samples.length === 0) return [];
  const origin = new Date(originIso).getTime();
  return samples.map((sample) => ({
    ...sample,
    seconds: Math.max(0, (new Date(sample.date).getTime() - origin) / 1000)
  }));
}

export async function getLocation(
  sessionKey: number,
  driverNumber: number,
  startIso: string,
  endIso: string,
  originIso: string = startIso
): Promise<LocationPoint[]> {
  const query =
    `session_key=${sessionKey}&driver_number=${driverNumber}` +
    `&date>=${encodeURIComponent(startIso)}&date<=${encodeURIComponent(endIso)}`;
  const points = await request(`/location?${query}`, z.array(LocationSchema));
  const origin = new Date(originIso).getTime();
  return points
    .map((point) => ({
      ...point,
      seconds: Math.max(0, (new Date(point.date).getTime() - origin) / 1000)
    }))
    .sort((a, b) => a.seconds - b.seconds);
}

export function latestSession(sessions: OpenF1Session[], types: string[]): OpenF1Session | null {
  const filtered = sessions.filter((session) => types.includes(session.type) && !session.cancelled);
  return filtered.at(-1) ?? null;
}
