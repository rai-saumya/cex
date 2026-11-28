import React from "react";

export function Sparkline({
  points,
  color,
  fill = true,
  height = 48,
}: {
  points: number[];
  color: string;
  fill?: boolean;
  height?: number;
}) {
  const w = 100;
  const h = height;
  if (points.length < 2) return <svg viewBox={`0 0 ${w} ${h}`} className="w-full" />;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const path = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((p - min) / range) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none" aria-hidden="true">
      {fill && <path d={`${path} L${w},${h} L0,${h} Z`} fill={color} opacity="0.12" />}
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}
