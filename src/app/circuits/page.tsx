import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar, StatCard } from "@/components/ui";
import { SEASONS, parseSeason, parseText } from "@/lib/params";
import { describeError } from "@/services/f1";
import { getCircuitRaces, getRaces } from "@/providers/jolpica";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CircuitsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);
  const circuitId = parseText(params.circuit);

  try {
    const races = await getRaces(season);
    const circuits = new Map<string, { id: string; name: string; locality: string | null; country: string | null }>();
    for (const race of races) {
      if (!circuits.has(race.circuit.id)) {
        circuits.set(race.circuit.id, {
          id: race.circuit.id,
          name: race.circuit.name,
          locality: race.circuit.locality,
          country: race.circuit.country
        });
      }
    }
    const list = [...circuits.values()].sort((a, b) => a.name.localeCompare(b.name));
    const selected = list.find((circuit) => circuit.id === circuitId) ?? list[0] ?? null;
    const history = selected ? await getCircuitRaces(selected.id) : [];
    const orderedHistory = [...history].sort((a, b) => b.season - a.season || b.round - a.round).slice(0, 12);
    const currentRace = races.find((race) => race.circuit.id === selected?.id);
    const first = [...history].sort((a, b) => a.season - b.season)[0];

    return (
      <>
        <PageHeader
          eyebrow={`Track characteristics / ${season}`}
          title="Circuits"
          subtitle="Circuit profiles and event history from verified provider metadata. No track outline is drawn without a verified geometry source."
        />

        <PickerBar label="Circuit selection">
          <FieldLabel label="Season">
            <select name="season" defaultValue={season} className="field min-w-24">
              {SEASONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Circuit" className="min-w-72 flex-1">
            <select name="circuit" defaultValue={selected?.id ?? ""} className="field w-full">
              {list.map((circuit) => (
                <option key={circuit.id} value={circuit.id}>
                  {circuit.name} · {circuit.country ?? "—"}
                </option>
              ))}
            </select>
          </FieldLabel>
        </PickerBar>

        {!selected ? (
          <div className="mt-4">
            <Panel title="Circuit selection"><EmptyState title="No circuits returned" body="Jolpica returned no circuits for this season." /></Panel>
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            <div className="panel panel-pad">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="eyebrow">Circuit intelligence</div>
                  <h2 className="mt-1 font-heading text-2xl font-bold text-ink">{selected.name}</h2>
                  <div className="mt-2 text-[11px] text-muted">
                    {selected.locality ?? "Locality unavailable"} · {selected.country ?? "Country unavailable"}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="cyan">Jolpica metadata</Badge>
                  <Badge tone="amber">Geometry unavailable</Badge>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Events in history" value={history.length} note="All seasons returned by provider" accent="cyan" />
              <StatCard label="First recorded" value={first?.season ?? "—"} note={first ? first.name : "No history"} />
              <StatCard label="Latest event" value={orderedHistory[0]?.season ?? "—"} note={orderedHistory[0]?.name ?? "No event"} />
              <StatCard label="Lap record" value="—" note="No verified record source in MVP" accent="amber" />
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
              <Panel title="Event history" tag="Verified" bodyClassName="!p-0">
                {orderedHistory.length === 0 ? (
                  <div className="p-5"><EmptyState title="No event history" body="The provider returned no races for this circuit." /></div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">Recent events at this circuit, newest first.</caption>
                      <thead>
                        <tr>
                          <th scope="col" className="w-16">Season</th>
                          <th scope="col" className="w-14">Round</th>
                          <th scope="col">Grand Prix</th>
                          <th scope="col">Date</th>
                          <th scope="col" className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderedHistory.map((race) => (
                          <tr key={`${race.season}-${race.round}`}>
                            <td className="num text-dim">{race.season}</td>
                            <td className="num text-dim">{race.round}</td>
                            <td className="text-ink">{race.name}</td>
                            <td className="text-muted">{formatDate(race.date)}</td>
                            <td className="text-right">
                              <Link href={`/sessions?season=${race.season}&round=${race.round}`} className="text-[11px] font-semibold text-cyan hover:underline">
                                Session
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <DataSource>
                  <span>Source: Jolpica circuits and races</span>
                  <span>·</span>
                  <span>Hyperlink targets are internal session views</span>
                </DataSource>
              </Panel>

              <div className="grid gap-4">
                <Panel title="Circuit metadata" tag="Observed">
                  <dl className="grid gap-3 text-[11px]">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Circuit ID</dt>
                      <dd className="font-mono text-right text-ink">{selected.id}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Locality</dt>
                      <dd className="text-right text-ink">{selected.locality ?? "—"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Country</dt>
                      <dd className="text-right text-ink">{selected.country ?? "—"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Current calendar</dt>
                      <dd className="text-right text-ink">{currentRace ? `Round ${currentRace.round}` : "Not in this season"}</dd>
                    </div>
                  </dl>
                  {currentRace ? (
                    <Link href={`/sessions?season=${season}&round=${currentRace.round}`} className="btn mt-4 w-full">
                      Open {season} session
                    </Link>
                  ) : null}
                </Panel>

                <Panel title="Geometry" tag="Unavailable">
                  <div className="grid place-items-center rounded-lg border border-dashed border-[#354453] p-6 text-center">
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber">No verified geometry</div>
                    <p className="mt-2 text-[10px] leading-relaxed text-muted">
                      A circuit outline requires a separately licensed geometry source. The application does not draw a stylised
                      path or infer a track from car coordinates.
                    </p>
                  </div>
                </Panel>
              </div>
            </div>
          </div>
        )}
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Track characteristics" title="Circuits" />
        <ErrorPanel title="Circuit data could not be loaded" body={`${describeError(error)} Selected season: ${season}.`} />
      </>
    );
  }
}
