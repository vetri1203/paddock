import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { SEASONS, parseRound, parseSeason } from "@/lib/params";
import { describeError, getRaceContext } from "@/services/f1";
import { formatDate, formatLapTime, formatPoints } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);
  const round = parseRound(params.round);

  try {
    const context = await getRaceContext(season, round);
    const race = context.race;
    const winner = context.results.find((result) => result.position === 1);
    const pole = context.qualifying.find((result) => result.position === 1);
    const fastestLap = context.results.find((result) => result.fastestLapRank === 1);
    const generated = new Date().toISOString();
    const stopDurations = context.pitStops.map((stop) => stop.durationSeconds).filter((value): value is number => value !== null);
    const medianStop = stopDurations.length
      ? [...stopDurations].sort((a, b) => a - b)[Math.floor(stopDurations.length / 2)]
      : null;

    return (
      <>
        <div className="print:hidden">
          <PageHeader
            eyebrow={`Data output / ${season}`}
            title="Reports"
            subtitle="A sourced race report assembled from the selected classification. Export includes only the displayed, validated data."
            actions={
              <>
                <Link href={`/api/export?season=${season}&round=${race.round}`} className="btn">
                  Download CSV
                </Link>
                <PrintButton />
              </>
            }
          />
          <PickerBar label="Report selection">
            <FieldLabel label="Season">
              <select name="season" defaultValue={season} className="field min-w-24">
                {SEASONS.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </FieldLabel>
            <FieldLabel label="Grand Prix round" className="min-w-40">
              <input name="round" type="number" min={1} max={30} defaultValue={race.round} className="field w-full font-mono" />
            </FieldLabel>
          </PickerBar>
        </div>

        <article className="mt-4 grid gap-4">
          <div className="panel overflow-hidden">
            <div className="border-b border-border bg-gradient-to-br from-[#1c2935] to-[#111820] p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="cyan">Engineering report</Badge>
                <Badge tone="neutral">Round {race.round}</Badge>
                <Badge tone="green">Sourced</Badge>
              </div>
              <h2 className="mt-3 font-heading text-2xl font-bold text-ink sm:text-3xl">{race.name} — race review</h2>
              <p className="mt-2 text-xs text-muted">
                {race.circuit.name} · {race.circuit.locality ?? "—"} · {formatDate(race.date)} · Season {season}
              </p>
              <div className="mt-4 grid gap-2 text-[11px] text-muted sm:grid-cols-2 lg:grid-cols-4">
                <div><span className="text-dim">Winner:</span> <span className="text-ink">{winner?.driver.fullName ?? "—"}</span></div>
                <div><span className="text-dim">Pole:</span> <span className="text-ink">{pole?.driver.fullName ?? "—"}</span></div>
                <div><span className="text-dim">Fastest lap:</span> <span className="font-mono text-ink">{formatLapTime(fastestLap?.fastestLapTimeSeconds)}</span></div>
                <div><span className="text-dim">Generated:</span> <span className="text-ink">{generated.slice(0, 16).replace("T", " ")} UTC</span></div>
              </div>
            </div>
          </div>

          <Panel title="Race classification" tag="Jolpica" bodyClassName="!p-0">
            {context.results.length === 0 ? (
              <div className="p-5"><EmptyState title="No classification" body="A report cannot be generated without a classified result." /></div>
            ) : (
              <div className="scroll-x">
                <table className="data-table">
                  <caption className="px-4 pt-4">Source: Jolpica race results. Time or status is shown as supplied.</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="w-12">Pos</th>
                      <th scope="col">Driver</th>
                      <th scope="col">Constructor</th>
                      <th scope="col" className="text-right">Grid</th>
                      <th scope="col" className="text-right">Laps</th>
                      <th scope="col">Time / status</th>
                      <th scope="col" className="text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {context.results.map((result) => (
                      <tr key={result.driver.id}>
                        <td className="num text-dim">{result.position ?? result.positionText}</td>
                        <td className="text-ink">{result.driver.fullName}</td>
                        <td className="text-muted">{result.constructor?.name ?? "—"}</td>
                        <td className="num text-right text-muted">{result.grid ?? "—"}</td>
                        <td className="num text-right text-muted">{result.laps ?? "—"}</td>
                        <td className="font-mono text-[11px] text-muted">{result.timeText ?? result.status}</td>
                        <td className="num text-right text-ink">{formatPoints(result.points)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <DataSource>
              <span>Jolpica</span>
              <span>·</span>
              <span>Round {race.round}</span>
              <span>·</span>
              <span>Season {season}</span>
            </DataSource>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Qualifying summary" tag="Observed">
              {context.qualifying.length === 0 ? (
                <p className="text-xs text-muted">Qualifying results were not returned for this round.</p>
              ) : (
                <div className="scroll-x">
                  <table className="data-table">
                    <thead>
                      <tr><th scope="col" className="w-12">Pos</th><th scope="col">Driver</th><th scope="col" className="text-right">Best</th></tr>
                    </thead>
                    <tbody>
                      {context.qualifying.slice(0, 10).map((result) => {
                        const best = Math.min(...[result.q1Seconds, result.q2Seconds, result.q3Seconds].filter((value): value is number => value !== null));
                        return (
                          <tr key={result.driver.id}>
                            <td className="num text-dim">{result.position ?? "—"}</td>
                            <td className="text-ink">{result.driver.fullName}</td>
                            <td className="num text-right text-muted">{Number.isFinite(best) ? formatLapTime(best) : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title="Pit-stop summary" tag="Provider composite">
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="rounded-lg border border-border p-3">
                  <div className="label">Recorded stops</div>
                  <div className="mt-1 num text-lg text-ink">{context.pitStops.length}</div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="label">Median duration</div>
                  <div className="mt-1 num text-lg text-ink">{medianStop === null ? "—" : `${medianStop.toFixed(3)} s`}</div>
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-dim">
                Jolpica pit duration includes pit entry, exit and red-flag time. It is not stationary time and is not compared with OpenF1 stop duration.
              </p>
            </Panel>
          </div>

          <Panel title="Methodology and limitations" tag="Required reading">
            <ul className="grid gap-2 text-[11px] leading-relaxed text-muted">
              <li>· Results and classifications are provider-reported; no value is recalculated by PADDOCK.</li>
              <li>· Missing values remain missing and are rendered as an em dash.</li>
              <li>· Pit duration is a provider composite and is not a stationary stop measurement.</li>
              <li>· Telemetry, stints and weather are outside this report; they require an OpenF1 session selection.</li>
              <li>· This report is not a prediction and does not assert causality for any outcome.</li>
            </ul>
            <DataSource>
              <span>Generated by PADDOCK</span>
              <span>·</span>
              <span>Not affiliated with Formula 1, the FIA, teams or drivers</span>
            </DataSource>
          </Panel>
        </article>
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Data output" title="Reports" />
        <ErrorPanel title="Report could not be generated" body={`${describeError(error)} Selected season: ${season}.`} />
      </>
    );
  }
}
