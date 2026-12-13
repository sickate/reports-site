import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Cpu,
  ArrowDownRight,
  ArrowRight,
  Box,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Expand,
  Minimize,
  MousePointer2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { stages, catalogSources } from './catalog.js';
import { supplies } from './supply.js';
import Research from './Research.jsx';
import './fab.css';

const Scene = lazy(() => import('./Scene.jsx'));
const groups = [
  ['硅料与晶圆', 0, 3],
  ['薄膜与图形转移', 3, 9],
  ['掺杂、互连与量测', 9, 15],
  ['测试与封装', 15, 20],
];
const number = (i) => String(i + 1).padStart(2, '0');
const total = stages.reduce((sum, s) => sum + s.parts.length, 0);
const norm = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·-]/g, '');
const entries = stages.flatMap((s, i) => [
  { i, j: -1, label: s.machine, terms: [s.name, s.machine, s.output] },
  ...s.parts.map((p, j) => ({ i, j, label: p.name, terms: [p.name, p.segment, ...p.vendors, p.role] })),
]);

function Finder({ go }) {
  const [query, set] = useState('');
  const [active, focus] = useState(false);
  const needle = norm(query);
  const hits = needle
    ? entries
        .filter((e) => e.terms.some((t) => norm(t).includes(needle)))
        .sort((a, b) => Number(norm(b.label).includes(needle)) - Number(norm(a.label).includes(needle)))
    : [];
  function pick({ i, j }) {
    go(i, j);
    set('');
    focus(false);
  }
  return (
    <div
      className="fab-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) focus(false);
      }}
    >
      <Search size={17} />
      <input
        type="search"
        aria-label="搜索工序、部件或公司"
        placeholder="搜设备、材料、厂商…"
        value={query}
        onFocus={() => focus(true)}
        onChange={(e) => {
          set(e.target.value);
          focus(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') focus(false);
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && hits.length) pick(hits[0]);
        }}
      />
      {active && needle && (
        <div className="fab-results">
          <small>{hits.length ? hits.length + ' 项匹配' : '未找到相关记录，试试「真空泵」'}</small>
          {hits.map((h) => (
            <button key={h.i + '-' + h.j} onClick={() => pick(h)}>
              <span>{h.label}</span>
              <small>{stages[h.i].name}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChipFab() {
  const [params, update] = useSearchParams();
  const index = stages.findIndex((s) => s.id === params.get('step'));
  const i = index < 0 ? 6 : index;
  const stage = stages[i];
  const j = Number(params.get('part') || 0) - 1;
  const selected = Number.isInteger(j) && stage.parts[j] ? j : -1;
  const part = stage.parts[selected];
  const company = part?.vendors.includes(params.get('company')) ? params.get('company') : '';
  const product = params.has('product') && !part;
  const exploded = selected >= 0 || params.has('open');
  const relations = supplies.filter((r) => r.stage === stage.id && r.part === part?.name);
  const [reset, bump] = useState(0);
  const [wide, expand] = useState(false);
  const research = useRef(null);
  const viewer = useRef(null);
  const list = useRef(null);
  const current = useRef(null);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape') expand(false);
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);
  useEffect(() => {
    const el = current.current,
      box = list.current;
    if (el && box) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
    else if (box) box.scrollTop = 0;
  }, [i, selected]);
  function go(step, idx = -1, open = false, name = '', output = false) {
    const next = { step: stages[step].id };
    if (idx >= 0) next.part = idx + 1;
    else if (open) next.open = '1';
    if (name) next.company = name;
    if (output) next.product = '1';
    update(next);
    if (step !== i) bump((n) => n + 1);
  }
  function read(name = '') {
    expand(false);
    go(i, selected, true, name);
    requestAnimationFrame(() => research.current?.scrollIntoView({ block: 'start' }));
  }
  const select = (idx) => go(i, idx, true);
  const back = () => viewer.current?.scrollIntoView({ block: 'start' });
  return (
    <article className="fab">
      <header className="fab-head">
        <div>
          <h1>
            从硅到芯片 <span>3D 制造图谱</span>
          </h1>
          <p>
            {stages.length} 道工序 · {total} 条设备、部件与材料记录
          </p>
        </div>
        <Finder
          go={(...args) => {
            go(...args);
            requestAnimationFrame(back);
          }}
        />
      </header>
      <div className="fab-desk">
        <select
          className="fab-mobile"
          aria-label="选择制造工序"
          value={i}
          onChange={(e) => go(Number(e.target.value), -1, false, '', product)}
        >
          {stages.map((s, k) => (
            <option key={s.id} value={k}>
              {number(k)}　{s.name} · {s.machine}
            </option>
          ))}
        </select>
        <nav className="fab-route" aria-label="制造工序">
          {groups.map(([title, start, end]) => (
            <div key={title}>
              <strong>{title}</strong>
              <div>
                {stages.slice(start, end).map((s, k) => (
                  <button
                    key={s.id}
                    onClick={() => go(k + start, -1, false, '', product)}
                    aria-current={i === k + start ? 'step' : undefined}
                  >
                    <b>{number(start + k)}</b>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <section ref={viewer} className={'fab-view' + (wide ? ' fab-wide' : '')}>
          <div className="fab-model">
            <div className="fab-toolbar">
              <div>
                {[false, true].map((open, k) => (
                  <button
                    key={k}
                    aria-pressed={!product && open === exploded}
                    onClick={() => go(i, -1, open)}
                  >
                    {open ? <Boxes size={16} /> : <Box size={16} />}
                    {open ? '爆炸图' : '整机'}
                  </button>
                ))}
                <button aria-pressed={product} onClick={() => go(i, -1, false, '', true)}>
                  <Cpu size={16} />
                  产物
                </button>
              </div>
              <div>
                <button aria-label="重置视角" title="重置视角" onClick={() => bump((n) => n + 1)}>
                  <RotateCcw size={16} />
                </button>
                <button aria-label={wide ? '退出大图' : '放大视图'} onClick={() => expand(!wide)}>
                  {wide ? <Minimize size={17} /> : <Expand size={17} />}
                </button>
              </div>
            </div>
            <div className="fab-canvas">
              <Suspense fallback={<p>正在装配模型…</p>}>
                <Scene
                  product={product}
                  stage={stage}
                  exploded={exploded}
                  selected={selected}
                  onSelect={select}
                  onExplode={() => go(i, -1, true)}
                  resetKey={reset}
                />
              </Suspense>
            </div>
            <div className="fab-tips">
              <MousePointer2 size={14} />
              {product ? '工件示意' : exploded ? '点选拆件' : '点击整机拆解'} · 拖动旋转 · 滚轮或双指缩放
            </div>
            <div className="fab-next">
              <button disabled={!i} onClick={() => go(i - 1, -1, false, '', product)} aria-label="上一站">
                <ChevronLeft size={19} />
              </button>
              <span>
                <small>{number(i)} / 20　工序产出</small>
                {stage.output}
              </span>
              <button
                disabled={i === 19}
                onClick={() => go(i + 1, -1, false, '', product)}
                aria-label="下一站"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
          <aside className="fab-meta">
            <div>
              <h2>{stage.machine}</h2>
              <p>{stage.description}</p>
            </div>
            {part && (
              <div className="fab-detail" aria-live="polite">
                <button aria-label="关闭部件详情" onClick={() => select(-1)}>
                  <X size={16} />
                </button>
                <strong>{part.name}</strong>
                <p>{part.role}</p>
                <button className="fab-link" onClick={() => read()}>
                  {part.segment} · 产业研究 <ArrowDownRight size={15} />
                </button>
                {relations.length > 0 && (
                  <button className="fab-evidence" onClick={() => read()}>
                    {relations[0].from} · {relations[0].to}　查看披露 ↘
                  </button>
                )}
                <div>
                  {part.vendors.map((v) => (
                    <button key={v} onClick={() => read(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="fab-list" ref={list}>
              {stage.parts.map((p, k) => (
                <div key={k}>
                  {(k === 0 || k === 5) && (
                    <h3>{k === 0 ? '可拆解部件 · 05' : '配套设备与耗材 · ' + (stage.parts.length - 5)}</h3>
                  )}
                  <button
                    ref={selected === k ? current : null}
                    onClick={() => select(k)}
                    aria-pressed={selected === k}
                  >
                    <b>{k < 5 ? number(k) : '·'}</b>
                    <span>{p.name}</span>
                    <small>
                      {supplies.some((r) => r.stage === stage.id && r.part === p.name) ? '有披露' : p.kind}
                    </small>
                    <ChevronRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          </aside>
        </section>
      </div>
      <div className="fab-note">
        模型为原理示意，前五项可在图中定位。工序按代表路线排列，薄膜、光刻、刻蚀与清洗会反复进行。厂商按产品领域列举，具体客户关系以披露为准。
      </div>
      {part && (
        <div className="fab-read" ref={research}>
          <button className="fab-link" onClick={back}>
            ↑ 返回 {stage.machine}
          </button>
          {!!relations.length && !company && (
            <section className="fab-supply">
              <h3>公开披露的企业关系</h3>
              {relations.map((r) => (
                <div key={r.from + r.to + r.note}>
                  <strong>
                    {r.from} · {r.to}
                  </strong>
                  <p>
                    {r.note}{' '}
                    <a href={r.url} target="_blank" rel="noreferrer">
                      披露原文 ↗
                    </a>
                  </p>
                </div>
              ))}
            </section>
          )}
          <Research key={stage.id + selected} stage={stage} part={part} company={company} onCompany={read} />
        </div>
      )}
      <details className="fab-refs">
        <summary>供货、合作与投资记录 · {supplies.length} 条</summary>
        {supplies.map((r) => (
          <div key={r.note}>
            <button
              className="fab-link"
              onClick={() => {
                const step = stages.findIndex((s) => s.id === r.stage);
                go(
                  step,
                  stages[step].parts.findIndex((p) => p.name === r.part),
                );
                requestAnimationFrame(back);
              }}
            >
              {r.part}　{r.from} · {r.to} ↗
            </button>
            {r.note}{' '}
            <a href={r.url} target="_blank" rel="noreferrer">
              原文 ↗
            </a>
          </div>
        ))}
      </details>
      <details className="fab-refs">
        <summary>设备与工艺资料来源</summary>
        {catalogSources.map((s) => (
          <a key={s.url} href={s.url}>
            {s.name} ↗
          </a>
        ))}
      </details>
      <footer className="fab-foot">
        <strong>全链路参考</strong>
        <a href="https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made">
          ASML 制造流程 ↗
        </a>
        <a href="https://www.semi.org/en/semi-press-release/global-semiconductor-materials-market-revenue-reaches-record-73.2-billion-dollars-in-2025-semi-reports">
          SEMI 2025 材料市场 ↗
        </a>
        <Link to="/reports/2026-04-semiconductor-upstream">
          上游细分数据 <ArrowRight size={13} />
        </Link>
        <Link to="/reports/2026-11-china-semiconductor">
          中国制造全景图 <ArrowRight size={13} />
        </Link>
      </footer>
    </article>
  );
}
