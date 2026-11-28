import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Maximize2, Minimize2, Minus, Plus, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { Candle } from "../lib/types";
import { fmtPrice, fmtCompact } from "../lib/format";

function niceStep(rawStep: number) {
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const niceResidual = residual >= 5 ? 10 : residual >= 2 ? 5 : residual >= 1 ? 2 : 1;
  return niceResidual * magnitude;
}

function niceTicks(low: number, high: number, count: number) {
  const step = niceStep((high - low) / count || 1);
  const start = Math.ceil(low / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= high; v += step) ticks.push(v);
  return ticks;
}

function downloadCsv(candles: Candle[], filename: string) {
  const header = "time,open,high,low,close,volume";
  const rows = candles.map((c) => `${new Date(c.time).toISOString()},${c.open},${c.high},${c.low},${c.close},${c.volume}`);
  const blob = new Blob([header + "\n" + rows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CandleChart({
  candles,
  loading,
  label,
}: {
  candles: Candle[];
  loading?: boolean;
  label?: string;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 760, height: 300 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [percentMode, setPercentMode] = useState(false);
  const [logScale, setLogScale] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomCount, setZoomCount] = useState<number | null>(null);
  const [offsetFromEnd, setOffsetFromEnd] = useState(0);

  useEffect(() => {
    setZoomCount(null);
    setOffsetFromEnd(0);
  }, [label]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        setSize({ width: Math.max(width, 1), height: Math.max(height, 1) });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onChange() {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapperRef.current?.requestFullscreen();
  }

  const fullDisplay = useMemo(() => {
    if (!percentMode || candles.length === 0) return candles;
    const base = candles[0]!.open || 1;
    return candles.map((c) => ({
      time: c.time,
      open: ((c.open - base) / base) * 100,
      high: ((c.high - base) / base) * 100,
      low: ((c.low - base) / base) * 100,
      close: ((c.close - base) / base) * 100,
      volume: c.volume,
    }));
  }, [candles, percentMode]);

  const { width: w, height: h } = size;
  const hasData = candles.length > 0;

  const total = candles.length;
  const count = Math.max(5, zoomCount ?? total);
  const dataCount = Math.min(count, total);
  const windowEnd = Math.min(total, Math.max(dataCount, total - offsetFromEnd));
  const windowStart = Math.max(0, windowEnd - dataCount);
  const windowedCandles = candles.slice(windowStart, windowEnd);
  const display = fullDisplay.slice(windowStart, windowEnd);
  const padStart = count - windowedCandles.length;
  const isZoomed = count !== total || offsetFromEnd > 0;

  function zoomIn() {
    setZoomCount((prev) => Math.max(5, Math.round((prev ?? total) * 0.75)));
  }

  function zoomOut() {
    setZoomCount((prev) => Math.round((prev ?? total) / 0.75));
  }

  function panLeft() {
    setOffsetFromEnd((prev) => {
      const step = Math.max(1, Math.round(dataCount * 0.2));
      return Math.min(total - dataCount, prev + step);
    });
  }

  function panRight() {
    setOffsetFromEnd((prev) => Math.max(0, prev - Math.max(1, Math.round(dataCount * 0.2))));
  }

  function resetZoom() {
    setZoomCount(null);
    setOffsetFromEnd(0);
  }

  return (
    <div ref={wrapperRef} className={isFullscreen ? "bg-[#0b0e11] p-2 h-full" : "h-full"}>
      <div ref={containerRef} className="relative h-full w-full select-none" style={isFullscreen ? { height: "100vh" } : undefined}>
        <span className="pointer-events-none absolute bottom-6 left-2 z-0 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800/50 text-xs font-bold text-neutral-600">
          C
        </span>

        {loading && <div className="absolute inset-0 rounded-md bg-neutral-900 animate-pulse" />}

        {!loading && !hasData && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">No chart data yet</div>
        )}

        {!loading && hasData && (
          <ChartBody
            candles={windowedCandles}
            display={display}
            slotCount={count}
            padStart={padStart}
            w={w}
            h={h}
            label={label}
            percentMode={percentMode}
            logScale={logScale}
            hoverIndex={hoverIndex}
            hoverY={hoverY}
            setHoverIndex={setHoverIndex}
            setHoverY={setHoverY}
          />
        )}

        <div className="absolute right-1 top-0.5 z-10 flex items-center gap-1">
          <button
            onClick={() => downloadCsv(candles, (label ?? "chart").replace(/[^\w-]+/g, "_"))}
            disabled={!hasData}
            aria-label="Download chart data as CSV"
            title="Download CSV"
            className="rounded p-1 text-neutral-500 hover:bg-neutral-900 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-30"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="rounded p-1 text-neutral-500 hover:bg-neutral-900 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>

        {!loading && hasData && (
          <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
            <button
              onClick={zoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="rounded-md bg-neutral-700 p-1.5 text-neutral-200 shadow-lg hover:bg-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={zoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="rounded-md bg-neutral-700 p-1.5 text-neutral-200 shadow-lg hover:bg-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={panLeft}
              disabled={windowStart === 0}
              aria-label="Pan left"
              title="Pan left"
              className="rounded-md bg-neutral-700 p-1.5 text-neutral-200 shadow-lg hover:bg-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-30"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={panRight}
              disabled={offsetFromEnd === 0}
              aria-label="Pan right"
              title="Pan right"
              className="rounded-md bg-neutral-700 p-1.5 text-neutral-200 shadow-lg hover:bg-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-30"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={resetZoom}
              disabled={!isZoomed}
              aria-label="Reset zoom"
              title="Reset zoom"
              className="rounded-md bg-neutral-700 p-1.5 text-neutral-200 shadow-lg hover:bg-neutral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-30"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="absolute bottom-0.5 right-1 z-10 flex items-center gap-3 text-[10px] font-mono text-neutral-500">
          <button
            onClick={() => setPercentMode((v) => !v)}
            aria-pressed={percentMode}
            className={`rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${percentMode ? "text-emerald-400" : "hover:text-neutral-300"}`}
          >
            %
          </button>
          <button
            onClick={() => setLogScale((v) => !v)}
            disabled={percentMode}
            aria-pressed={logScale}
            title={percentMode ? "Log scale is unavailable in % mode" : undefined}
            className={`rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-30 ${logScale ? "text-emerald-400" : "hover:text-neutral-300"}`}
          >
            log
          </button>
        </div>
      </div>
    </div>
  );
}

function ChartBody({
  candles,
  display,
  slotCount,
  padStart,
  w,
  h,
  label,
  percentMode,
  logScale,
  hoverIndex,
  hoverY,
  setHoverIndex,
  setHoverY,
}: {
  candles: Candle[];
  display: Candle[];
  slotCount: number;
  padStart: number;
  w: number;
  h: number;
  label?: string;
  percentMode: boolean;
  logScale: boolean;
  hoverIndex: number | null;
  hoverY: number | null;
  setHoverIndex: (v: number | null) => void;
  setHoverY: (v: number | null) => void;
}) {
  const priceAxisW = 68;
  const timeAxisH = 20;
  const legendH = 22;
  const volH = Math.max(40, (h - legendH - timeAxisH) * 0.18);
  const plotTop = legendH;
  const plotH = h - legendH - timeAxisH - volH;
  const plotW = w - priceAxisW;

  const dHigh = Math.max(...display.map((c) => c.high));
  const dLow = Math.min(...display.map((c) => c.low));
  const logSafe = logScale && dLow > 0;
  const logLow = logSafe ? Math.log(dLow) : 0;
  const logHigh = logSafe ? Math.log(dHigh) : 0;
  const range = (logSafe ? logHigh - logLow : dHigh - dLow) || 1;
  const maxVol = Math.max(...display.map((c) => c.volume), 1);

  const slot = plotW / slotCount;
  const bodyW = Math.max(1.5, slot * 0.6);

  const y = (value: number) => {
    const v = logSafe ? Math.log(Math.max(value, 1e-9)) - logLow : value - dLow;
    return plotTop + (1 - v / range) * plotH;
  };
  const yToValue = (py: number) => {
    const frac = 1 - (py - plotTop) / plotH;
    return logSafe ? Math.exp(logLow + frac * range) : dLow + frac * range;
  };

  const hTicks = logSafe
    ? Array.from({ length: 6 }, (_, i) => Math.exp(logLow + (range * i) / 5))
    : niceTicks(dLow, dHigh, 6);

  const volTicks = niceTicks(0, maxVol, 4).filter((v) => v > 0);

  const vTickCount = Math.max(2, Math.min(8, Math.floor(plotW / 110)));
  const vTickEvery = Math.max(1, Math.floor(display.length / vTickCount));
  const vTickIndexes = display.map((_, i) => i).filter((i) => i % vTickEvery === 0);

  const activeIndex = hoverIndex ?? display.length - 1;
  const active = display[activeIndex]!;
  const rawActive = candles[activeIndex]!;
  const first = display[0]!;
  const up = active.close >= active.open;
  const color = up ? "#0ecb81" : "#f6465d";
  const changePct = first.open ? ((active.close - first.open) / first.open) * 100 : 0;
  const lastDisplay = display[display.length - 1]!;
  const lastY = Math.min(plotTop + plotH, Math.max(plotTop, y(lastDisplay.close)));
  const lastUp = lastDisplay.close >= lastDisplay.open;

  const sma20 = (() => {
    const n = Math.min(20, candles.length);
    if (n === 0) return 0;
    const slice = candles.slice(-n);
    return slice.reduce((sum, c) => sum + c.volume, 0) / n;
  })();

  function formatTick(time: number, prevTime?: number) {
    const d = new Date(time);
    const sameDay = prevTime !== undefined && new Date(prevTime).toDateString() === d.toDateString();
    if (sameDay) {
      return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function valueLabel(v: number) {
    return percentMode ? `${v >= 0 ? "+" : ""}${v.toFixed(2)}%` : fmtPrice(v);
  }

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (x > plotW || py > plotTop + plotH) {
      setHoverIndex(null);
      setHoverY(null);
      return;
    }
    const idx = Math.floor(x / slot) - padStart;
    if (idx < 0 || idx > display.length - 1) {
      setHoverIndex(null);
      setHoverY(null);
      return;
    }
    setHoverIndex(idx);
    setHoverY(py);
  }

  function handleMouseLeave() {
    setHoverIndex(null);
    setHoverY(null);
  }

  return (
    <>
      {label && (
        <div className="absolute left-1 top-0.5 z-10 flex items-center gap-1 text-xs font-mono text-neutral-400">
          <span className={`h-2 w-2 rounded-full ${lastUp ? "bg-emerald-400" : "bg-red-400"}`} aria-hidden="true" />
          <span className="text-neutral-200">{label}</span>{" "}
          <span>
            O{fmtPrice(rawActive.open)} H{fmtPrice(rawActive.high)} L{fmtPrice(rawActive.low)} C{fmtPrice(rawActive.close)}{" "}
          </span>
          <span className={up ? "text-emerald-400" : "text-red-400"}>
            {active.close - active.open >= 0 ? "+" : ""}
            {valueLabel(active.close - active.open)} ({changePct >= 0 ? "+" : ""}
            {changePct.toFixed(2)}%)
          </span>
        </div>
      )}

      <svg
        width={w}
        height={h}
        className="block"
        role="img"
        aria-label="Price candlestick chart"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {hTicks.map((price) => (
          <g key={price}>
            <line x1={0} x2={plotW} y1={y(price)} y2={y(price)} stroke="#1a1d23" strokeWidth="1" />
            <text x={plotW + 6} y={y(price) + 3} fontSize="10" fill="#737373" fontFamily="ui-monospace, monospace">
              {valueLabel(price)}
            </text>
          </g>
        ))}

        {vTickIndexes.map((i) => {
          const cx = (padStart + i) * slot + slot / 2;
          return (
            <g key={i}>
              <line x1={cx} x2={cx} y1={plotTop} y2={plotTop + plotH + volH} stroke="#1a1d23" strokeWidth="1" />
              <text x={cx} y={h - 6} fontSize="10" fill="#737373" textAnchor="middle" fontFamily="ui-monospace, monospace">
                {formatTick(display[i]!.time, display[i - vTickEvery]?.time)}
              </text>
            </g>
          );
        })}

        <line x1={0} x2={plotW} y1={plotTop + plotH} y2={plotTop + plotH} stroke="#2a2e35" strokeWidth="1" />

        <text x={4} y={plotTop + plotH + 12} fontSize="10" fill="#737373" fontFamily="ui-monospace, monospace">
          Volume SMA <tspan fill="#0ecb81">{fmtCompact(sma20)}</tspan>
        </text>
        {volTicks.map((v) => (
          <text key={v} x={plotW + 6} y={plotTop + plotH + volH - (v / maxVol) * volH + 3} fontSize="10" fill="#737373" fontFamily="ui-monospace, monospace">
            {fmtCompact(v)}
          </text>
        ))}

        {display.map((c, i) => {
          const candleUp = c.close >= c.open;
          const candleColor = candleUp ? "#0ecb81" : "#f6465d";
          const cx = (padStart + i) * slot + slot / 2;
          const bodyTop = y(Math.max(c.open, c.close));
          const bodyBottom = y(Math.min(c.open, c.close));
          const barTop = plotTop + plotH + volH - (c.volume / maxVol) * volH;
          return (
            <g key={c.time}>
              <line x1={cx} x2={cx} y1={y(c.high)} y2={y(c.low)} stroke={candleColor} strokeWidth="1" />
              <rect x={cx - bodyW / 2} y={bodyTop} width={bodyW} height={Math.max(1, bodyBottom - bodyTop)} fill={candleColor} />
              <rect
                x={cx - bodyW / 2}
                y={barTop}
                width={bodyW}
                height={plotTop + plotH + volH - barTop}
                fill={candleColor}
                opacity="0.4"
              />
            </g>
          );
        })}

        <line x1={0} x2={plotW} y1={lastY} y2={lastY} stroke={color} strokeWidth="1" strokeDasharray="3,3" />
        <rect x={plotW} y={lastY - 8} width={priceAxisW} height={16} fill={color} />
        <text x={plotW + 6} y={lastY + 3} fontSize="10" fill="#0b0e11" fontWeight="600" fontFamily="ui-monospace, monospace">
          {valueLabel(lastDisplay.close)}
        </text>

        {hoverIndex !== null && hoverY !== null && (
          <g pointerEvents="none">
            <line
              x1={(padStart + hoverIndex) * slot + slot / 2}
              x2={(padStart + hoverIndex) * slot + slot / 2}
              y1={0}
              y2={h}
              stroke="#9ca3af"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
            <line x1={0} x2={plotW} y1={hoverY} y2={hoverY} stroke="#9ca3af" strokeWidth="1" strokeDasharray="4,4" />
            <rect x={plotW} y={hoverY - 8} width={priceAxisW} height={16} fill="#2a2e35" />
            <text x={plotW + 6} y={hoverY + 3} fontSize="10" fill="#d4d4d4" fontFamily="ui-monospace, monospace">
              {valueLabel(yToValue(hoverY))}
            </text>
            <rect x={(padStart + hoverIndex) * slot + slot / 2 - 44} y={h - timeAxisH} width={88} height={timeAxisH} fill="#2a2e35" />
            <text
              x={(padStart + hoverIndex) * slot + slot / 2}
              y={h - 6}
              fontSize="10"
              fill="#d4d4d4"
              textAnchor="middle"
              fontFamily="ui-monospace, monospace"
            >
              {new Date(display[hoverIndex]!.time).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </text>
          </g>
        )}
      </svg>
    </>
  );
}
