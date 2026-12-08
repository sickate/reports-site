import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
import { GRADES } from '../data/meta.js';

// ── Tooltip layer: one floating card shared by every mark on the page ──
const TipCtx = createContext({ show: () => {}, hide: () => {} });

export function TipProvider({ children }) {
  const [tip, setTip] = useState(null);
  const ref = useRef(null);
  const show = useCallback((content, x, y) => setTip({ content, x, y }), []);
  const hide = useCallback(() => setTip(null), []);
  useEffect(() => {
    if (!tip) return undefined;
    const off = () => setTip(null);
    window.addEventListener('scroll', off, { passive: true });
    return () => window.removeEventListener('scroll', off);
  }, [tip]);
  const [pos, setPos] = useState({ left: -9999, top: 0 });
  useIsoLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const vw = window.innerWidth; const vh = window.innerHeight;
    let left = tip.x + 14; let top = tip.y + 14;
    if (left + r.width > vw - 8) left = Math.max(8, tip.x - r.width - 14);
    if (left + r.width > vw - 8) left = Math.max(8, vw - r.width - 8);
    if (top + r.height > vh - 8) top = Math.max(8, tip.y - r.height - 14);
    setPos({ left, top });
  }, [tip]);
  return (
    <TipCtx.Provider value={{ show, hide }}>
      {children}
      {tip && (
        <div ref={ref} className="mln-tip" role="tooltip" style={{ left: pos.left, top: pos.top }}>
          <TipBody {...tip.content} />
        </div>
      )}
    </TipCtx.Provider>
  );
}

// Props to spread onto any mark: hover, keyboard focus and tap all open the tooltip.
export function useTip() {
  const { show, hide } = useContext(TipCtx);
  return useCallback((content) => ({
    tabIndex: 0,
    onMouseEnter: (e) => show(content, e.clientX, e.clientY),
    onMouseMove: (e) => show(content, e.clientX, e.clientY),
    onMouseLeave: hide,
    onFocus: (e) => { const r = e.currentTarget.getBoundingClientRect(); show(content, r.left + Math.min(r.width, 40), r.bottom - 8); },
    onBlur: hide,
    onClick: (e) => { const r = e.currentTarget.getBoundingClientRect(); show(content, r.left + Math.min(r.width, 40), r.bottom - 8); },
  }), [show, hide]);
}

function TipBody({ title, value, lines = [], grade, grades, date, basis, sourceUrl, sourceLabel }) {
  const gs = grades || (grade ? [grade] : []);
  return (
    <>
      {title && <div className="mln-tip__title">{title}</div>}
      {value && <div className="mln-tip__value">{value}</div>}
      {lines.filter(Boolean).map((l, i) => <div key={i} className="mln-tip__line">{l}</div>)}
      {basis && <div className="mln-tip__basis">{basis}</div>}
      {(gs.length > 0 || date) && (
        <div className="mln-tip__meta">
          {gs.map((g) => <GradeTag key={g} grade={g} />)}
          {date && <span>{date}</span>}
        </div>
      )}
      {(sourceUrl || sourceLabel) && <div className="mln-tip__src">{sourceUrl ? hostOf(sourceUrl) : sourceLabel}</div>}
    </>
  );
}

export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };

export function GradeTag({ grade }) {
  const g = GRADES[grade];
  if (!g) return null;
  return <span className={`mln-grade mln-grade--${grade}`} title={g.long}>{g.label}</span>;
}

export function SourceLink({ url, label, children }) {
  if (url) return <a className="mln-src" href={url} target="_blank" rel="noreferrer noopener">{children || hostOf(url)}</a>;
  if (label) return <span className="mln-src mln-src--plain">{children || label}</span>;
  return <span className="mln-src mln-src--plain">link not re-verified</span>;
}

export function SectionHead({ id, zh, en, lede }) {
  return (
    <header className="mln-sechead" id={id}>
      <h2><span>{zh}</span> <small>{en}</small></h2>
      {lede && <p>{lede}</p>}
    </header>
  );
}

export function Swatch({ color, hatched, outlined }) {
  return <span className={`mln-swatch${hatched ? ' mln-hatch' : ''}${outlined ? ' mln-swatch--outline' : ''}`} style={{ '--c': color }} aria-hidden="true" />;
}
