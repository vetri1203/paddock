import { PaddockLoader } from "@/components/paddock-loader";

export default function Loading() {
  return (
    <div className="grid min-h-[55vh] place-items-center" aria-busy="true">
      <div className="panel w-full max-w-md p-6">
        <PaddockLoader label="Pit crew preparing data" detail="Fetching, validating and normalising session data…" />
        <p className="mt-4 text-[10px] leading-relaxed text-dim">
          The pit-stop animation is decorative. It does not represent real progress, and it stops when the view is ready.
        </p>
      </div>
    </div>
  );
}
