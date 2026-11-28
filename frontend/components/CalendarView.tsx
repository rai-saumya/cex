import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCalendar } from "../hooks/useCalendar";
import { fmtCompact } from "../lib/format";

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function CalendarView() {
  const [cursor, setCursor] = useState(() => new Date());
  const month = monthKey(cursor);
  const { days, loading, error } = useCalendar(month);

  const firstWeekday = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const leadingBlanks = Array.from({ length: firstWeekday });

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-lg font-semibold">Calendar</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            aria-label="Previous month"
            className="p-1.5 rounded hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-sm font-medium w-32 text-center">
            {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </span>
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            aria-label="Next month"
            className="p-1.5 rounded hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="text-sm text-neutral-500 mb-4">Each day's top mover and total volume, computed from real candle history.</p>

      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : loading ? (
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 28 }).map((_, i) => (
            <div key={i} className="h-20 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="text-center text-xs text-neutral-500 pb-1">
              {d}
            </div>
          ))}
          {leadingBlanks.map((_, i) => (
            <div key={`blank-${i}`} />
          ))}
          {days.map((day) => {
            const up = (day.topMover?.changePct ?? 0) >= 0;
            return (
              <div key={day.date} className="rounded-lg border border-neutral-800 p-2 min-h-20">
                <div className="text-xs text-neutral-500">{Number(day.date.slice(-2))}</div>
                {day.topMover ? (
                  <>
                    <div className="text-xs font-medium truncate mt-1">{day.topMover.symbol}</div>
                    <div className={`text-xs ${up ? "text-emerald-400" : "text-red-400"}`}>
                      {up ? "+" : ""}
                      {day.topMover.changePct.toFixed(2)}%
                    </div>
                    <div className="text-[10px] text-neutral-600 mt-0.5">{fmtCompact(day.totalVolume)} vol</div>
                  </>
                ) : (
                  <div className="text-xs text-neutral-700 mt-1">No data</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
