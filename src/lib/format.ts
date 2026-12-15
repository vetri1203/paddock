export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(3).padStart(6, "0")}`;
}

export function formatGap(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  return `${seconds >= 0 ? "+" : ""}${seconds.toFixed(3)}`;
}

export function formatPoints(points: number | null | undefined): string {
  if (points === null || points === undefined || !Number.isFinite(points)) return "—";
  return Number.isInteger(points) ? String(points) : points.toFixed(1);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export function formatSessionDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short"
  }).format(date);
}

export function formatDurationClock(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function compoundLabel(compound: string | null | undefined): string {
  switch ((compound ?? "").toUpperCase()) {
    case "SOFT":
      return "Soft";
    case "MEDIUM":
      return "Medium";
    case "HARD":
      return "Hard";
    case "INTERMEDIATE":
      return "Inter";
    case "WET":
      return "Wet";
    default:
      return "Unknown";
  }
}

export function compoundTone(compound: string | null | undefined): string {
  switch ((compound ?? "").toUpperCase()) {
    case "SOFT":
      return "border-red/60 bg-red/10 text-redtext";
    case "MEDIUM":
      return "border-amber/50 bg-amber/10 text-amber";
    case "HARD":
      return "border-white/40 bg-white/10 text-ink";
    case "INTERMEDIATE":
      return "border-green/50 bg-green/10 text-green";
    case "WET":
      return "border-blue-500/60 bg-blue-500/10 text-blue-300";
    default:
      return "border-border bg-raised text-dim";
  }
}

export function initials(first?: string | null, last?: string | null): string {
  return `${(first ?? "").slice(0, 1)}${(last ?? "").slice(0, 1)}`.toUpperCase() || "—";
}

export function safeNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function parseLapDuration(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = value.split(":").map(Number);
  if (parts.some((part) => !Number.isFinite(part))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}
