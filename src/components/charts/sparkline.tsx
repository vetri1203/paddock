import { cn } from "@/lib/format";

export interface SparkPoint {
  label: string;
  value: number;
}

export function Sparkline({
  title,
  points,
  unit,
  color = "var(--cyan)",
  className
}: {
  title: string;
  points: SparkPoint[];
  unit: string;
  color?: string;
  className?: string;
}) {
  if (points.length < 2) {
    return <div className="rounded-lg border border-dashed border-[#354453] p-6 text-center text-xs text-muted">Not enough data to draw {title.toLowerCase()}.</div>;
  }
  const width = 720;
  const height = 200;
  const padding = { top: 16, right: 16, bottom: 24, left: 16 };
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (index: number) => padding.left + (index / (points.length - 1)) * (width - padding.left - padding.right);
  const y = (value: number) => padding.top + (1 - (value - min) / span) * (height - padding.top - padding.bottom);
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1).toFixed(1)},${height - padding.bottom} L${x(0).toFixed(1)},${height - padding.bottom} Z`;
  const gradientId = `spark-${title.replace(/\W+/g, "") || "chart"}`;

  return (
    <figure className={cn("min-w-0", className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`${title}. ${points.length} points, from ${points[0].value} to ${points[points.length - 1].value} ${unit}.`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke="#2b3946" strokeDasharray="3 5">
          {[0.25, 0.5, 0.75].map((fraction) => (
            <line
              key={fraction}
              x1={padding.left}
              x2={width - padding.right}
              y1={padding.top + fraction * (height - padding.top - padding.bottom)}
              y2={padding.top + fraction * (height - padding.top - padding.bottom)}
            />
          ))}
        </g>
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point, index) => (
          <circle key={`${point.label}-${index}`} cx={x(index)} cy={y(point.value)} r={index === points.length - 1 ? 3.5 : 1.8} fill={color} />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-dim">
        <span>{points[0].label}</span>
        <span>
          {points[points.length - 1].label} · {points[points.length - 1].value} {unit}
        </span>
      </div>
      <details className="mt-2 text-[10px] text-dim">
        <summary className="cursor-pointer">View {title.toLowerCase()} data</summary>
        <table className="data-table mt-2">
          <thead>
            <tr><th>Point</th><th>Value ({unit})</th></tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.label}><td>{point.label}</td><td className="num">{point.value}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
