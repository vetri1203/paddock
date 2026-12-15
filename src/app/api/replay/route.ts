import { z } from "zod";
import { getCarData, getLocation } from "@/providers/openf1";
import type { ReplayLapPayload, ReplaySide } from "@/domain/replay";

export const dynamic = "force-dynamic";

const WindowSchema = z.object({
  driver: z.number().int().positive(),
  start: z.string().refine((value) => Number.isFinite(Date.parse(value)), "invalid ISO timestamp"),
  duration: z.number().min(5).max(300)
});

const QuerySchema = z.object({
  session: z.coerce.number().int().positive(),
  lap: z.coerce.number().int().positive(),
  drivers: z
    .string()
    .transform((value) => [...new Set(value.split(",").map(Number).filter((number) => Number.isInteger(number) && number > 0))])
    .refine((values) => values.length >= 1 && values.length <= 6, "select between 1 and 6 drivers"),
  windows: z
    .string()
    .transform((value) => {
      try {
        return JSON.parse(value) as unknown;
      } catch {
        return null;
      }
    })
    .pipe(z.array(WindowSchema).min(1).max(6))
});

async function loadSide(
  sessionKey: number,
  driverNumber: number,
  startIso: string,
  endIso: string,
  lapSeconds: number
): Promise<ReplaySide | null> {
  const [samples, location] = await Promise.all([
    getCarData(sessionKey, driverNumber, startIso, endIso, startIso).catch(() => []),
    getLocation(sessionKey, driverNumber, startIso, endIso, startIso).catch(() => [])
  ]);
  if (samples.length === 0 && location.length === 0) return null;
  return { number: driverNumber, lapSeconds, samples, location };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    session: searchParams.get("session") ?? undefined,
    lap: searchParams.get("lap") ?? undefined,
    drivers: searchParams.get("drivers") ?? undefined,
    windows: searchParams.get("windows") ?? undefined
  });

  if (!parsed.success) {
    return Response.json({ error: "Invalid replay parameters." }, { status: 400 });
  }

  const { session, lap, drivers, windows } = parsed.data;
  try {
    const sides = await Promise.all(
      drivers.map(async (driverNumber) => {
        const window = windows.find((item) => item.driver === driverNumber);
        if (!window) return null;
        const start = new Date(window.start);
        const end = new Date(start.getTime() + (window.duration + 0.8) * 1000);
        return loadSide(session, driverNumber, start.toISOString(), end.toISOString(), window.duration);
      })
    );
    const payload: ReplayLapPayload = { lap, sides: sides.filter((side): side is ReplaySide => side !== null) };
    return Response.json(payload, {
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" }
    });
  } catch {
    return Response.json({ error: "Replay data is unavailable for this lap." }, { status: 502 });
  }
}
