import { useEffect, useMemo, useRef, useState } from "react";
import "./brush.css";

const MIN_DATE = "2022-11-30";
const MAX_DATE = "2026-12-20";
const MIN_SPAN = 7;
const DAY = 86400000;
const MIN_TIME = Date.parse(`${MIN_DATE}T00:00:00Z`);
const MAX_TIME = Date.parse(`${MAX_DATE}T00:00:00Z`);
const TOTAL = MAX_TIME - MIN_TIME;
const stamp = (date) => Date.parse(`${date}T00:00:00Z`);
const iso = (time) => new Date(time).toISOString().slice(0, 10);
const pct = (time) => ((time - MIN_TIME) / TOTAL) * 100;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function monthBuckets(events) {
  const buckets = [];
  const counts = new Map();
  (events ?? []).forEach((event) => {
    if (!event?.date || (event.region !== "US" && event.region !== "CN"))
      return;
    const key = event.date.slice(0, 7);
    counts.set(key, {
      ...(counts.get(key) ?? { US: 0, CN: 0 }),
      [event.region]: (counts.get(key)?.[event.region] ?? 0) + 1,
    });
  });
  let year = 2022;
  let month = 11;
  while (year < 2026 || (year === 2026 && month <= 12)) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const monthStart = Date.UTC(year, month - 1, 1);
    const monthEnd = Date.UTC(year, month, 1);
    const visibleStart = Math.max(MIN_TIME, monthStart);
    const visibleEnd = Math.min(MAX_TIME, monthEnd);
    buckets.push({
      key,
      year,
      month,
      left: pct(visibleStart),
      width: Math.max(0, pct(visibleEnd) - pct(visibleStart)),
      ...(counts.get(key) ?? { US: 0, CN: 0 }),
    });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return buckets;
}

export default function Brush({ start, end, onChange, events }) {
  const trackRef = useRef(null);
  const dragRef = useRef(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const buckets = useMemo(() => monthBuckets(events), [events]);
  const startTime = clamp(stamp(start), MIN_TIME, MAX_TIME - MIN_SPAN * DAY);
  const endTime = clamp(stamp(end), startTime + MIN_SPAN * DAY, MAX_TIME);
  const left = pct(startTime);
  const right = pct(endTime);
  const narrow = trackWidth > 0 && ((right - left) / 100) * trackWidth <= 36;
  const emit = (a, b) => onChange(iso(a), iso(b));

  useEffect(() => {
    const node = trackRef.current;
    if (!node) return undefined;
    const measure = () => setTrackWidth(node.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const positionTime = (event) => {
    const rect = trackRef.current.getBoundingClientRect();
    return clamp(
      MIN_TIME + ((event.clientX - rect.left) / rect.width) * TOTAL,
      MIN_TIME,
      MAX_TIME,
    );
  };

  const pointerDown = (mode) => (event) => {
    if (mode === "pan" && event.target !== event.currentTarget) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode,
      x: event.clientX,
      start: startTime,
      end: endTime,
    };
    if (mode === "pan" && event.target === trackRef.current) {
      const width = endTime - startTime;
      const at = Math.round(positionTime(event) / DAY) * DAY;
      const nextStart = clamp(at - width / 2, MIN_TIME, MAX_TIME - width);
      dragRef.current = {
        mode: "pan",
        x: event.clientX,
        start: nextStart,
        end: nextStart + width,
      };
      emit(nextStart, nextStart + width);
    }
  };

  const pointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId))
      return;
    const delta =
      Math.round(
        (((event.clientX - drag.x) /
          trackRef.current.getBoundingClientRect().width) *
          TOTAL) /
          DAY,
      ) * DAY;
    if (drag.mode === "start")
      emit(
        clamp(drag.start + delta, MIN_TIME, endTime - MIN_SPAN * DAY),
        endTime,
      );
    else if (drag.mode === "end")
      emit(
        startTime,
        clamp(drag.end + delta, startTime + MIN_SPAN * DAY, MAX_TIME),
      );
    else {
      const width = drag.end - drag.start;
      const nextStart = clamp(drag.start + delta, MIN_TIME, MAX_TIME - width);
      emit(nextStart, nextStart + width);
    }
  };
  const pointerUp = (event) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const keyboard = (mode) => (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const step = (event.shiftKey ? 30 : 1) * DAY;
    if (mode === "pan") {
      const width = endTime - startTime;
      const next =
        event.key === "Home"
          ? MIN_TIME
          : event.key === "End"
            ? MAX_TIME - width
            : clamp(
                startTime + (event.key === "ArrowRight" ? step : -step),
                MIN_TIME,
                MAX_TIME - width,
              );
      emit(next, next + width);
    } else if (mode === "start") {
      const next =
        event.key === "Home"
          ? MIN_TIME
          : event.key === "End"
            ? endTime - MIN_SPAN * DAY
            : clamp(
                startTime + (event.key === "ArrowRight" ? step : -step),
                MIN_TIME,
                endTime - MIN_SPAN * DAY,
              );
      emit(next, endTime);
    } else {
      const next =
        event.key === "Home"
          ? startTime + MIN_SPAN * DAY
          : event.key === "End"
            ? MAX_TIME
            : clamp(
                endTime + (event.key === "ArrowRight" ? step : -step),
                startTime + MIN_SPAN * DAY,
                MAX_TIME,
              );
      emit(startTime, next);
    }
  };

  return (
    <section className="aim-brush" aria-label="日期范围选择器">
      <div
        className="aim-brush-track"
        ref={trackRef}
        onPointerDown={pointerDown("pan")}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
      >
        <div className="aim-brush-months" aria-hidden="true">
          {buckets.map(({ key, US, CN, left: monthLeft, width }) => (
            <span
              className="aim-brush-month"
              key={key}
              style={{ left: `${monthLeft}%`, width: `${width}%` }}
            >
              <i
                className="aim-brush-us"
                style={{ height: `${Math.min(22, US * 3 + (US ? 2 : 0))}px` }}
              />
              <i
                className="aim-brush-cn"
                style={{ height: `${Math.min(22, CN * 3 + (CN ? 2 : 0))}px` }}
              />
            </span>
          ))}
        </div>
        <div className="aim-brush-years" aria-hidden="true">
          {[2023, 2024, 2025, 2026].map((year) => (
            <span
              key={year}
              style={{ left: `${pct(stamp(`${year}-01-01`))}%` }}
            >
              {year}
            </span>
          ))}
        </div>
        <div
          className="aim-brush-selection"
          data-testid="brush-pan"
          role="slider"
          tabIndex={0}
          aria-label="平移日期范围"
          aria-valuemin={MIN_TIME}
          aria-valuemax={MAX_TIME - (endTime - startTime)}
          aria-valuenow={startTime}
          aria-valuetext={`${start} 至 ${end}`}
          onPointerDown={pointerDown("pan")}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onKeyDown={keyboard("pan")}
          style={{ left: `${left}%`, width: `${right - left}%` }}
        />
        {narrow && (
          <div
            className="aim-brush-pan-hit"
            aria-hidden="true"
            onPointerDown={pointerDown("pan")}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerCancel={pointerUp}
            style={{ left: `${(left + right) / 2}%` }}
          />
        )}
        <div
          className={`aim-brush-grip aim-brush-grip-start${narrow ? " is-narrow" : ""}`}
          data-testid="brush-start"
          role="slider"
          tabIndex={0}
          aria-label="开始日期"
          aria-valuemin={MIN_TIME}
          aria-valuemax={endTime - MIN_SPAN * DAY}
          aria-valuenow={startTime}
          aria-valuetext={start}
          onPointerDown={pointerDown("start")}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onKeyDown={keyboard("start")}
          style={{ left: `${left}%` }}
        >
          <span />
        </div>
        <div
          className={`aim-brush-grip aim-brush-grip-end${narrow ? " is-narrow" : ""}`}
          data-testid="brush-end"
          role="slider"
          tabIndex={0}
          aria-label="结束日期"
          aria-valuemin={startTime + MIN_SPAN * DAY}
          aria-valuemax={MAX_TIME}
          aria-valuenow={endTime}
          aria-valuetext={end}
          onPointerDown={pointerDown("end")}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onKeyDown={keyboard("end")}
          style={{ left: `${right}%` }}
        >
          <span />
        </div>
      </div>
    </section>
  );
}
