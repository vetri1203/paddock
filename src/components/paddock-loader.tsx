import Image from "next/image";
import { cn } from "@/lib/format";

export function PaddockLoader({
  label = "Pit crew preparing data",
  detail = "Loading session data…",
  size = "md",
  className
}: {
  label?: string;
  detail?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const tyre = size === "sm" ? 46 : 62;
  return (
    <div className={cn("flex items-center gap-4", className)} role="status" aria-live="polite" aria-label={`${label}. ${detail}`}>
      <div className="relative grid shrink-0 place-items-center" style={{ width: tyre, height: tyre }}>
        <Image
          src="/assets/pit-tyre-256.png"
          alt=""
          width={256}
          height={256}
          priority
          draggable={false}
          className="paddock-tyre-spin select-none"
          style={{ width: tyre, height: tyre }}
        />
        <span className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_18px_rgba(225,6,0,0.22)]" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-redtext">{label}</div>
        <div className={cn("mt-1 text-muted", size === "sm" ? "text-[11px]" : "text-xs")}>{detail}</div>
        <div className="mt-2 h-1 w-36 overflow-hidden rounded-full bg-raised">
          <div className="paddock-loader-bar h-full w-1/3 rounded-full bg-cyan" />
        </div>
      </div>
    </div>
  );
}

export function PaddockOverlay({ label, detail }: { label?: string; detail?: string }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-bg/75 p-6 backdrop-blur-sm">
      <div className="panel w-full max-w-md p-5 shadow-2xl">
        <PaddockLoader label={label} detail={detail} />
        <p className="mt-3 text-[10px] leading-relaxed text-dim">
          Fetching, validating and normalising provider data. The pit crew animation is decorative and does not represent real progress.
        </p>
      </div>
    </div>
  );
}
