import { parseRound, parseSeason } from "@/lib/params";
import { describeError, getRaceContext } from "@/services/f1";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const season = parseSeason(searchParams.get("season") ?? undefined);
  const round = parseRound(searchParams.get("round") ?? undefined);

  try {
    const context = await getRaceContext(season, round);
    const header = [
      "season",
      "round",
      "race",
      "circuit",
      "date",
      "position",
      "position_text",
      "driver",
      "driver_code",
      "constructor",
      "grid",
      "laps",
      "points",
      "status",
      "time",
      "source"
    ];
    const rows = context.results.map((result) => [
      season,
      context.race.round,
      context.race.name,
      context.race.circuit.name,
      context.race.date,
      result.position ?? "",
      result.positionText,
      result.driver.fullName,
      result.driver.code ?? "",
      result.constructor?.name ?? "",
      result.grid ?? "",
      result.laps ?? "",
      result.points,
      result.status,
      result.timeText ?? "",
      "Jolpica"
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const filename = `paddock_${season}_round-${context.race.round}_results.csv`;
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return new Response(`PADDOCK export failed: ${describeError(error)}`, {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}
