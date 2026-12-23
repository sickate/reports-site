import { useEffect, useRef, useState } from "react";

// Shared bits for the insight charts, matching the tracker page's visual language.
export const INK = {
  primary: "#e4ebf6",
  secondary: "#a0b2ca",
  muted: "#8496b0",
  grid: "#1d2c3e",
  axis: "#3a4d68",
  surface: "#091524",
};
// Validated on #091524 (dark): see dataviz validator in the PR notes.
export const REGION = { US: "#33aec4", CN: "#cb8f3a" };
export const POLICY_INK = "#c3cfdd"; // neutral; policy marks also differ by shape (hollow diamond)
export const COMPANY = { OpenAI: "#8f7ae6", Anthropic: "#d9735b" };
export const TICKER = ["#5aa469", "#c46fb0"];
export const BAR = "#3a86d8";
export const REGION_NAME = { US: "美国", CN: "中国", POLICY: "政策" };

export function useWidth(initial = 720) {
  const ref = useRef(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(260, Math.floor(entry.contentRect.width))),
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

export const ms = (date) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`);

export function scale(d0, d1, r0, r1) {
  const f = (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
  f.invert = (p) => d0 + ((p - r0) / (r1 - r0 || 1)) * (d1 - d0);
  return f;
}

export function yearTicks(start, end) {
  const out = [];
  for (let y = new Date(start).getUTCFullYear(); y <= new Date(end).getUTCFullYear(); y++) {
    const t = Date.UTC(y, 0, 1);
    if (t >= start && t <= end) out.push({ t, label: `${y}` });
  }
  return out;
}

/** Tooltip box inside the chart wrapper, flipped near the right edge. */
export function Tip({ x, y, width, children, id }) {
  const w = Math.min(250, width - 8);
  const want = x + 14 + w <= width ? x + 14 : x - w - 14;
  const left = Math.max(4, Math.min(want, width - w - 4));
  return (
    <div className="aim-tip" id={id} role="status" style={{ left, top: Math.max(0, y), width: w }}>
      {children}
    </div>
  );
}

export function Swatch({ color, shape = "dot", hollow = false }) {
  return (
    <svg width="12" height="12" aria-hidden="true" className="aim-swatch">
      {shape === "diamond" ? (
        <path d="M6 1.5 L10.5 6 L6 10.5 L1.5 6 Z" fill={hollow ? "none" : color} stroke={color} strokeWidth="1.6" />
      ) : shape === "band" ? (
        <rect x="0" y="2" width="12" height="8" rx="1" fill={color} />
      ) : shape === "rect" ? (
        <rect x="0" y="2" width="12" height="8" rx="2" fill={color} />
      ) : (
        <circle cx="6" cy="6" r="4.5" fill={color} />
      )}
    </svg>
  );
}
