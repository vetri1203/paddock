import { PaddockLoader } from "@/components/paddock-loader";

export default function RaceReplayLoading() {
  return (
    <div className="grid min-h-[55vh] place-items-center" aria-busy="true">
      <div className="panel w-full max-w-md p-6">
        <PaddockLoader label="Race replay warming up" detail="Loading lap range, drivers and replay metadata…" />
        <p className="mt-4 text-[10px] leading-relaxed text-dim">
          The next lap will be prefetched once the replay starts.
        </p>
      </div>
    </div>
  );
}
