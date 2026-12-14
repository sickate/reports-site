import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Map,
  Factory,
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
import { catalogSources } from './catalog.js';
import { machines as stages } from './atlas.js';
import { precisionSources } from './precision.js';
import { sites } from './factoryData.js';
import { CapabilityProvider, LocalBench, PartBench } from './Capability.jsx';
import { stageTopics } from './capabilityData.js';
import Domestic from './Domestic.jsx';
import { categories, domesticSearch } from './domestic.js';
import Panorama from './Panorama.jsx';
import Comparison from './Comparison.jsx';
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

const locations = sites.map((s) => ({
  site: s.id,
  label: s.name,
  terms: [
    s.name,
    s.company,
    s.city,
    s.kind,
    s.input,
    s.output,
    s.short,
    ...s.processes,
    ...(s.id === 'quartzite' ? ['沙子', '砂子', '石英砂'] : []),
  ],
}));
function Finder({ go, showSite, showChain }) {
  const [query, set] = useState('');
  const [active, focus] = useState(false);
  const needle = norm(query);
  const hits = needle
    ? [...locations, ...domesticSearch, ...entries]
        .filter((e) => e.terms.some((t) => norm(t).includes(needle)))
        .sort((a, b) => Number(norm(b.label).includes(needle)) - Number(norm(a.label).includes(needle)))
    : [];
  function pick({ i, j, site, sector, ticker }) {
    if (sector) showChain(sector, ticker);
    else if (site) showSite(site);
    else go(i, j);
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
        placeholder="搜厂址、设备、公司或股票代码…"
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
            <button key={h.site || h.ticker || h.sector || h.i + '-' + h.j} onClick={() => pick(h)}>
              <span>{h.label}</span>
              <small>{h.ticker || (h.sector ? '国产链' : h.site ? '厂址' : stages[h.i].name)}</small>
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
  const domestic = params.has('cn') || params.has('stock');
  const overview =
    !domestic && index < 0 && !['part', 'product', 'open', 'detail'].some((k) => params.has(k));
  const stage = stages[i];
  const siteId = sites.find((s) => s.id === params.get('site'))?.id;
  const filter = params.has('evidence') ? { evidence: params.get('evidence') } : {};
  const detailed = stage.meshes.length > 5 && params.has('detail') && !params.has('product');
  const visibleOrder = detailed ? stage.order : stage.parts.map((_, i) => i);
  const meshCount = detailed ? stage.meshes.length : 5;
  function showChain(id, stock) {
    expand(false);
    update({ cn: id, ...(stock ? { stock } : {}), ...(siteId ? { site: siteId } : {}), ...filter });
    if (!stock) window.scrollTo(0, 0);
  }
  function showSite(id) {
    expand(false);
    update(id ? { site: id, ...filter } : filter);
    window.scrollTo(0, 0);
  }
  function openStage(id, site) {
    update({
      step: id,
      ...filter,
      ...(site ? { site } : {}),
      ...(stages.find((s) => s.id === id)?.meshes.length > 5 ? { open: '1', detail: '1' } : {}),
    });
    window.scrollTo(0, 0);
  }
  const j = Number(params.get('part') || 0) - 1;
  const selected = Number.isInteger(j) && stage.parts[j] ? j : -1;
  const part = stage.parts[selected];
  const company = part?.vendors.includes(params.get('company')) ? params.get('company') : '';
  const product = params.has('product') && !part;
  const exploded = detailed || selected >= 0 || params.has('open');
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
  }, [i, selected, detailed, overview]);
  function go(step, idx = -1, open = false, name = '', output = false, detail = step === i && detailed) {
    const next = { step: stages[step].id, ...filter };
    if (siteId) next.site = siteId;
    if (!output && detail && stages[step].meshes.length > 5) next.detail = '1';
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
    <CapabilityProvider
      navigate={(target) => {
        expand(false);
        update({ ...target, ...(siteId ? { site: siteId } : {}), ...filter });
        if (target.company) requestAnimationFrame(() => research.current?.scrollIntoView());
        else if (!target.stock) window.scrollTo(0, 0);
      }}
    >
      <article className="fab">
        <header className="fab-head">
          <div>
            <h1>
              从硅到芯片 <span>3D 制造图谱</span>
            </h1>
            <p>
              {sites.length} 个厂址与矿区 · {stages.length} 道工序 · {total} 条设备材料记录 · 77 家国产企业
            </p>
          </div>
          <Finder
            showSite={showSite}
            showChain={showChain}
            go={(...args) => {
              const [step, idx] = args;
              const target = stages[step];
              go(step, idx, false, '', false, idx >= 5 && target.meshes.includes(target.parts[idx]));
              requestAnimationFrame(back);
            }}
          />
        </header>
        <nav className="fab-modes" aria-label="图谱视图">
          <button aria-pressed={overview} onClick={() => showSite(siteId)}>
            <Map size={16} />
            工厂全景
          </button>
          <button aria-pressed={domestic} onClick={() => showChain('foundry')}>
            <Factory size={16} />
            国产链
          </button>
          <button
            aria-pressed={!domestic && !overview && !detailed}
            onClick={() => go(i, -1, false, '', false, false)}
          >
            <Boxes size={16} />
            设备拆解
          </button>
          {['lithography', 'etch', 'deposition'].map((id, k) => (
            <button
              key={id}
              className="fab-quick"
              aria-pressed={!overview && stage.id === id && detailed}
              onClick={() => openStage(id, siteId)}
            >
              {['光刻', '刻蚀', '沉积'][k]}精拆
            </button>
          ))}
        </nav>
        {domestic ? (
          <Domestic params={params} show={showChain} openStage={(id) => openStage(id, siteId)} />
        ) : overview ? (
          <Panorama params={params} update={update} openStage={openStage} />
        ) : (
          <>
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
                          aria-pressed={!product && !detailed && open === exploded}
                          onClick={() => go(i, -1, open, '', false, false)}
                        >
                          {open ? <Boxes size={16} /> : <Box size={16} />}
                          {open ? '爆炸图' : '整机'}
                        </button>
                      ))}
                      {stage.meshes.length > 5 && (
                        <button aria-pressed={detailed} onClick={() => go(i, -1, true, '', false, true)}>
                          精拆
                        </button>
                      )}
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
                        detailed={detailed}
                        stage={detailed ? { ...stage, parts: stage.meshes } : stage}
                        exploded={exploded}
                        selected={visibleOrder.indexOf(selected)}
                        onSelect={(idx) => select(visibleOrder[idx])}
                        onExplode={() => go(i, -1, true)}
                        resetKey={reset}
                      />
                    </Suspense>
                  </div>
                  <div className="fab-tips">
                    <MousePointer2 size={14} />
                    {product ? '工件示意' : exploded ? '点选拆件' : '点击整机拆解'} · 拖动旋转 ·
                    滚轮或双指缩放
                  </div>
                  <div className="fab-next">
                    <button
                      disabled={!i}
                      onClick={() => go(i - 1, -1, false, '', product)}
                      aria-label="上一站"
                    >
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
                    {stage.meshes.length > 5 && !wide && (
                      <button
                        className="fab-link"
                        onClick={() => document.querySelector('.fp-compare')?.scrollIntoView()}
                      >
                        历年财务与供应商对照 ↓
                      </button>
                    )}
                  </div>
                  {!part && (
                    <LocalBench
                      key={stage.id}
                      title="国内进展 · 分技术看差距"
                      compact
                      ids={stageTopics[stage.id]}
                    />
                  )}
                  {part && (
                    <div className="fab-detail" aria-live="polite">
                      <button aria-label="关闭部件详情" onClick={() => select(-1)}>
                        <X size={16} />
                      </button>
                      <strong>{part.name}</strong>
                      <p>{part.role}</p>
                      <PartBench stage={stage} part={part} />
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
                    {visibleOrder.map((k, position) => {
                      const p = stage.parts[k];
                      return (
                        <div key={k}>
                          {(position === 0 || position === meshCount) && (
                            <h3>
                              {position === 0
                                ? '可拆解部件 · ' + meshCount
                                : '配套设备与耗材 · ' + (stage.parts.length - meshCount)}
                            </h3>
                          )}
                          <button
                            ref={selected === k ? current : null}
                            onClick={() => select(k)}
                            aria-pressed={selected === k}
                          >
                            <b>{position < meshCount ? number(position) : '·'}</b>
                            <span>{p.name}</span>
                            <small>
                              {supplies.some((r) => r.stage === stage.id && r.part === p.name)
                                ? '有披露'
                                : p.kind}
                            </small>
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </aside>
              </section>
            </div>
            {part && (
              <LocalBench title={stage.name + ' · 国内进展与待验证能力'} ids={stageTopics[stage.id]} />
            )}
            <div className="fp-steps fp-locations">
              相关厂址
              {sites
                .filter((s) => s.steps.includes(stage.id) && !['quartzite', 'silicon'].includes(s.id))
                .map((s) => (
                  <button key={s.id} onClick={() => showSite(s.id)}>
                    {s.short} ↗
                  </button>
                ))}
            </div>
            <div className="fp-steps fp-locations">
              国产链相关环节
              {categories
                .filter((c) => c.steps.includes(stage.id))
                .map((c) => (
                  <button key={c.id} onClick={() => showChain(c.id)}>
                    {c.name} · {c.symbols.length} ↗
                  </button>
                ))}
              {!categories.some((c) => c.steps.includes(stage.id)) && (
                <button onClick={() => showChain('foundry')}>晶圆代工 ↗</button>
              )}
            </div>
            <div className="fab-note">
              模型为原理示意，带编号的部件可在图中定位。工序按代表路线排列，薄膜、光刻、刻蚀与清洗会反复进行。厂商按产品领域列举，具体客户关系以披露为准。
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
                <Research
                  key={stage.id + selected}
                  stage={stage}
                  part={part}
                  company={company}
                  onCompany={read}
                />
              </div>
            )}
            {stage.meshes.length > 5 && (
              <Comparison
                stage={stage}
                onPart={(k, name = '') => {
                  go(i, k, true, name, false, true);
                  requestAnimationFrame(() => research.current?.scrollIntoView());
                }}
              />
            )}
          </>
        )}
        <details className="fab-refs">
          <summary>各工序的供货、合作与投资记录 · {supplies.length} 条</summary>
          {supplies.map((r) => (
            <div key={r.stage + r.note + r.to}>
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
          {[...catalogSources, ...precisionSources].map((s) => (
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
    </CapabilityProvider>
  );
}
