import type { LocationPoint, TelemetrySample } from "@/domain/types";

export interface ReplaySide {
  number: number;
  lapSeconds: number;
  samples: TelemetrySample[];
  location: LocationPoint[];
}

export interface ReplayLapPayload {
  lap: number;
  sides: ReplaySide[];
}

export interface ReplayLapMeta {
  lapNumber: number;
  lapSeconds: number;
  dateStart: string;
  pitOut: boolean;
}
