export interface Circuit {
  id: string;
  name: string;
  locality: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  url: string | null;
}

export interface Race {
  season: number;
  round: number;
  name: string;
  date: string;
  time: string | null;
  url: string | null;
  circuit: Circuit;
}

export interface Driver {
  id: string;
  code: string | null;
  number: number | null;
  firstName: string;
  lastName: string;
  fullName: string;
  nationality: string | null;
  dateOfBirth: string | null;
  url: string | null;
}

export interface Constructor {
  id: string;
  name: string;
  nationality: string | null;
  url: string | null;
}

export interface DriverStanding {
  position: number | null;
  points: number;
  wins: number;
  driver: Driver;
  constructors: Constructor[];
}

export interface ConstructorStanding {
  position: number | null;
  points: number;
  wins: number;
  constructor: Constructor;
}

export interface RaceResult {
  season: number | null;
  round: number | null;
  raceName: string | null;
  raceDate: string | null;
  position: number | null;
  positionText: string;
  points: number;
  grid: number | null;
  laps: number | null;
  status: string;
  timeText: string | null;
  fastestLapRank: number | null;
  fastestLapTimeSeconds: number | null;
  driver: Driver;
  constructor: Constructor | null;
}

export interface QualifyingResult {
  season: number | null;
  round: number | null;
  position: number | null;
  driver: Driver;
  constructor: Constructor | null;
  q1Seconds: number | null;
  q2Seconds: number | null;
  q3Seconds: number | null;
}

export interface PitStop {
  driverId: string;
  lap: number | null;
  stop: number | null;
  timeText: string | null;
  durationSeconds: number | null;
  durationKind: "provider_composite";
}

export interface OpenF1Session {
  sessionKey: number;
  meetingKey: number;
  name: string;
  type: string;
  dateStart: string | null;
  dateEnd: string | null;
  year: number;
  circuitName: string;
  country: string;
  location: string;
  cancelled: boolean;
}

export interface OpenF1Driver {
  number: number;
  code: string;
  fullName: string;
  team: string;
  teamColour: string | null;
  countryCode: string | null;
}

export interface OpenF1Lap {
  lapNumber: number;
  dateStart: string | null;
  lapSeconds: number | null;
  sector1: number | null;
  sector2: number | null;
  sector3: number | null;
  speedTrap: number | null;
  pitOut: boolean | null;
}

export interface TelemetrySample {
  date: string;
  seconds: number;
  speedKph: number | null;
  throttlePct: number | null;
  brake: number | null;
  gear: number | null;
  rpm: number | null;
  drs: number | null;
}

export interface Stint {
  stintNumber: number;
  lapStart: number;
  lapEnd: number;
  compound: string;
  tyreAgeAtStart: number | null;
}

export interface OpenF1PitStop {
  lap: number | null;
  date: string | null;
  stopDurationSeconds: number | null;
  laneDurationSeconds: number | null;
  pitDurationSeconds: number | null;
}

export interface WeatherSample {
  date: string;
  airTemperatureC: number | null;
  trackTemperatureC: number | null;
  humidityPct: number | null;
  rainfall: number | null;
  windSpeed: number | null;
}


export interface LocationPoint {
  date: string;
  seconds: number;
  x: number;
  y: number;
  z: number | null;
}
