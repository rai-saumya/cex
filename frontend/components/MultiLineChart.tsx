import React from "react";

export function MultiLineChart({
  series,
}: {
  series: { label: string; color: string; points: number[] }[];
}) {
  const w = 600;
  const h = 260;
  const padding = 24;

  const allPoints = series.flatMap((s) => s.points);
  if (allPoints.length < 2) {
    return <div className="flex h-full items-center justify-center text-sm text-neutral-500">Loading chart…</div>;
  }

  const min = Math.min(...allPoints, 0);
  const max = Math.max(...allPoints, 0);
  const range = max - min || 1;

  const x = (i: number, len: number) => (i / (len - 1)) * (w - padding);
  const y = (v: number) => padding / 2 + (1 - (v - min) / range) * (h - padding);

  const gridValues = [max, max * 0.5, 0, min * 0.5].filter((v, i, arr) => arr.indexOf(v) === i);

  return (
    <svg viewBox={`0 0 ${w + 48} ${h}`} className="w-full h-full" preserveAspectRatio="none" role="img" aria-label="Index performance chart">
      {gridValues.map((v) => (
        <g key={v}>
          <line x1={0} x2={w} y1={y(v)} y2={y(v)} stroke="#1f2329" strokeWidth="1" strokeDasharray={v === 0 ? undefined : "3,3"} />
          <text x={w + 6} y={y(v) + 4} fontSize="10" fill="#737373">
            {v >= 0 ? "+" : ""}
            {v.toFixed(1)}%
          </text>
        </g>
      ))}
      {series.map((s) => {
        if (s.points.length < 2) return null;
        const path = s.points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i, s.points.length).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
        return <path key={s.label} d={path} fill="none" stroke={s.color} strokeWidth="1.5" />;
      })}
    </svg>
  );
}
