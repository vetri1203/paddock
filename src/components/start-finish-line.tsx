import type { LocationPoint } from "@/domain/types";

export function StartFinishLine({
  location,
  project
}: {
  location: LocationPoint[];
  project: (x: number, y: number) => { x: number; y: number };
}) {
  if (location.length < 2) return null;
  const a = project(location[0].x, location[0].y);
  const b = project(location[1].x, location[1].y);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const half = 9;
  const x1 = a.x + nx * half;
  const y1 = a.y + ny * half;
  const x2 = a.x - nx * half;
  const y2 = a.y - ny * half;
  const labelX = a.x + nx * (half + 10);
  const labelY = a.y + ny * (half + 10);

  return (
    <g aria-hidden="true">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f2f5f8" strokeWidth="3" strokeLinecap="butt" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0b0f14" strokeWidth="3" strokeDasharray="2 3" strokeLinecap="butt" />
      <text x={labelX} y={labelY} fill="#9aa7b4" fontSize="7" fontFamily="monospace" textAnchor="middle">S/F</text>
    </g>
  );
}
