import { cn } from "@/lib/format";

export interface ComparisonSeries {
  name: string;
  color: string;
  points: { label: string; value: number }[];
}

export function ComparisonLines({
  title,
  series,
  unit,
  className
}: {
  title: string;
  series: ComparisonSeries[];
  unit: string;
  className?: string;
}) {
  const available = series.filter((item) => item.points.length >= 2);
  if (available.length === 0) {
    return <div className="rounded-lg border border-dashed border-[#354453] p-6 text-center text-xs text-muted">Not enough data to draw {title.toLowerCase()}.</div>;
  }

  const width = 720;
  const height = 220;
  const padding = { top: 18, right: 18, bottom: 26, left: 18 };
  const values = available.flatMap((item) => item.points.map((point) => point.value));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const maxLength = Math.max(...available.map((item) => item.points.length));
  const x = (index: number, length: number) => padding.left + (length <= 1 ? 0 : (index / (length - 1)) * (width - padding.left - padding.right));
  const y = (value: number) => padding.top + (1 - (value - min) / span) * (height - padding.top - padding.bottom);
  const gradientId = `cmp-${title.replace(/\W+/g, "") || "chart"}`;

  return (
    <figure className={cn("min-w-0", className)}>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-[10px] text-muted">
        {available.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: item.color }} />
            {item.name}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`${title} comparison. ${available.map((item) => `${item.name}: ${item.points[0].value} to ${item.points[item.points.length - 1].value} ${unit}`).join(". ")}.`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#42b8d5" stopOpacity="0.1" />
            <stop offset="1" stopColor="#42b8d5" stopOpacity="0" />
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
        {available.map((item) => {
          const path = item.points
            .map((point, index) => `${index === 0 ? "M" : "L"}${x(index, item.points.length).toFixed(1)},${y(point.value).toFixed(1)}`)
            .join(" ");
          return (
            <g key={item.name}>
              <path d={path} fill="none" stroke={item.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {item.points.map((point, index) => (
                <circle key={`${point.label}-${index}`} cx={x(index, item.points.length)} cy={y(point.value)} r={index === item.points.length - 1 ? 3.2 : 1.6} fill={item.color} />
              ))}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-dim">
        <span>{available[0].points[0].label}</span>
        <span>
          {available[0].points[available[0].points.length - 1].label} · {maxLength} rounds
        </span>
      </div>
      <details className="mt-2 text-[10px] text-dim">
        <summary className="cursor-pointer">View {title.toLowerCase()} data</summary>
        <div className="scroll-x mt-2">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Round</th>
                {available.map((item) => (
                  <th key={item.name} scope="col" className="text-right">{item.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {available[0].points.map((point, index) => (
                <tr key={point.label}>
                  <td>{point.label}</td>
                  {available.map((item) => (
                    <td key={item.name} className="num text-right">{item.points[index]?.value ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
