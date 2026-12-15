import { PaddockLoader } from "@/components/paddock-loader";

export default function TelemetryLoading() {
  return (
    <div className="grid min-h-[55vh] place-items-center" aria-busy="true">
      <div className="panel w-full max-w-md p-6">
        <PaddockLoader label="Telemetry crew working" detail="Loading lap traces, location and tyre data…" />
        <p className="mt-4 text-[10px] leading-relaxed text-dim">
          Provider requests are rate-limited and cached. The loader is a visual cue, not a progress measurement.
        </p>
      </div>
    </div>
  );
}
