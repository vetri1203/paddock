import { EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar } from "@/components/ui";
import { TelemetryTabs } from "@/components/telemetry-tabs";
import { RaceReplay } from "@/components/race-replay";
import { DriverMultiPicker } from "@/components/driver-multi-picker";
import { SEASONS, parseNumber, parseSeason } from "@/lib/params";
import { describeError } from "@/services/f1";
import { getDrivers, getLaps, getSessions, getStints, latestSession } from "@/providers/openf1";
import type { ReplayLapMeta } from "@/domain/replay";
import type { Stint } from "@/domain/types";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Race Replay",
  description: "Replay a Formula 1 race lap range with up to six drivers, dominance-coloured track sections and next-lap prefetching."
};

function metaFromLaps(laps: Awaited<ReturnType<typeof getLaps>>): ReplayLapMeta[] {
  return laps
    .filter((lap) => lap.dateStart && lap.lapSeconds)
    .map((lap) => ({
      lapNumber: lap.lapNumber,
      lapSeconds: lap.lapSeconds as number,
      dateStart: lap.dateStart as string,
      pitOut: Boolean(lap.pitOut)
    }))
    .sort((x, y) => x.lapNumber - y.lapNumber);
}

export default async function RaceReplayPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const year = parseSeason(params.year);
  const requestedSession = parseNumber(params.session);
  const rawDrivers = params.drivers;
  const requestedNumbers = (Array.isArray(rawDrivers) ? rawDrivers : rawDrivers ? rawDrivers.split(",") : [])
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  const requestedFrom = parseNumber(params.from);
  const requestedTo = parseNumber(params.to);

  try {
    const sessions = (await getSessions(year)).filter((session) => !session.cancelled);
    const fallback = latestSession(sessions, ["Race"]) ?? sessions.at(-1) ?? null;
    const session = sessions.find((item) => item.sessionKey === requestedSession) ?? fallback;
    if (!session) {
      return (
        <>
          <PageHeader eyebrow={`Race replay / ${year}`} title="Race Replay" />
          <Panel title="Race replay"><EmptyState title="No sessions" body="OpenF1 has no sessions for this year." /></Panel>
        </>
      );
    }

    const allDrivers = await getDrivers(session.sessionKey);
    const selected = requestedNumbers.length
      ? allDrivers.filter((driver) => requestedNumbers.includes(driver.number))
      : allDrivers.slice(0, 2);
    const drivers = selected.slice(0, 6);

    const lapsByDriver: Record<number, ReplayLapMeta[]> = {};
    const stintsByDriver: Record<number, Stint[]> = {};
    await Promise.all(
      drivers.map(async (driver) => {
        const [laps, stints] = await Promise.all([
          getLaps(session.sessionKey, driver.number),
          getStints(session.sessionKey, driver.number).catch(() => [])
        ]);
        lapsByDriver[driver.number] = metaFromLaps(laps);
        stintsByDriver[driver.number] = stints;
      })
    );

    const primaryLaps = drivers[0] ? lapsByDriver[drivers[0].number] ?? [] : [];
    const maxLap = primaryLaps.at(-1)?.lapNumber ?? 1;
    const from = requestedFrom && requestedFrom >= 1 && requestedFrom <= maxLap ? requestedFrom : 1;
    const to = requestedTo && requestedTo >= from && requestedTo <= maxLap ? requestedTo : maxLap;

    return (
      <>
        <PageHeader
          eyebrow={`Race replay / ${year}`}
          title="Race Replay"
          subtitle="Play a selected lap range with up to six drivers. The track is coloured by the fastest driver in each equal-distance section, and the next lap is prefetched."
        />
        <TelemetryTabs active="race" year={year} session={session.sessionKey} driver={drivers[0]?.number} driver2={drivers[1]?.number} />

        <PickerBar label="Race replay selection">
          <FieldLabel label="Season">
            <select name="year" defaultValue={year} className="field min-w-20">
              {SEASONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Session" className="min-w-[220px] flex-1">
            <select name="session" defaultValue={session.sessionKey} className="field w-full">
              {sessions.map((option) => (
                <option key={option.sessionKey} value={option.sessionKey}>
                  {option.dateStart?.slice(0, 10)} · {option.circuitName} · {option.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="From lap">
            <select name="from" defaultValue={from} className="field">
              {Array.from({ length: maxLap }, (_, index) => index + 1).map((lap) => (
                <option key={lap} value={lap}>{lap}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="To lap">
            <select name="to" defaultValue={to} className="field">
              {Array.from({ length: maxLap }, (_, index) => index + 1).map((lap) => (
                <option key={lap} value={lap}>{lap}</option>
              ))}
            </select>
          </FieldLabel>
          <DriverMultiPicker
            drivers={allDrivers.map((driver) => ({ number: driver.number, code: driver.code, fullName: driver.fullName, team: driver.team }))}
            selected={drivers.map((driver) => driver.number)}
          />
        </PickerBar>

        <div className="mt-4">
          {drivers.length === 0 || primaryLaps.length === 0 ? (
            <Panel title="Race replay">
              <EmptyState title="No lap data" body="Select at least one driver with laps for this session." />
            </Panel>
          ) : (
            <Panel title="Race replay" tag={`Laps ${from}–${to}`}>
              <RaceReplay
                key={`${session.sessionKey}-${drivers.map((driver) => driver.number).join("-")}-${from}-${to}`}
                sessionKey={session.sessionKey}
                circuitName={session.circuitName}
                drivers={drivers.map((driver) => ({ number: driver.number, code: driver.code, fullName: driver.fullName, team: driver.team }))}
                lapsByDriver={lapsByDriver}
                stintsByDriver={stintsByDriver}
                from={from}
                to={to}
              />
            </Panel>
          )}
        </div>
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Race replay" title="Race Replay" />
        <ErrorPanel title="Race replay could not be loaded" body={`${describeError(error)} Selected season: ${year}.`} />
      </>
    );
  }
}
