import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { ArrowDown, ArrowUpRight, ChevronDown, Crosshair, Globe2, MapPin, X } from 'lucide-react';
import { projects, snapshots, included } from './data.js';
import Research from './Research';
import './styles.css';

const REGIONS = ['美国', '中国', '欧洲', '其他'];
const COLORS = ['#69d8de', '#f7b174', '#a5a0f5', '#81cbac', '#ed91af', '#89b5f2', '#d3cb84', '#b1c2cb'];
const STATUSES = { 已投运: 'live', 建设中: 'building', 已签约: 'signed', 已公告: 'announced' };
const WORLD = [[-59, -180], [80, 180]];
const GROUPS = ['地区', '公司'];
const TODAY = snapshots[0];
const companies = [...new Set(projects.map(project => project.company))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh-CN'));
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const dateLabel = year => year === TODAY ? '今日' : `${year} 年末`;
const capacity = project => project.value == null ? '未披露' : `${number.format(project.value)} ${project.unit}`;
const comparable = project => project.metric === 'IT负载' && project.unit === 'MW' && Number.isFinite(project.value);
const total = entries => entries.reduce((sum, project) => sum + project.value, 0);
const label = project => [project.site, project.phase].filter(Boolean).join(' · ');
const hasPoint = project => Number.isFinite(project.lat) && Number.isFinite(project.lon);
const pointKey = project => `${project.lat.toFixed(1)},${project.lon.toFixed(1)}`;
const statuses = Object.keys(STATUSES);
const sorted = entries => [...entries].sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status) || (a.year ?? Infinity) - (b.year ?? Infinity));

function Status({ value }) {
  return <span className={`cma-status ${STATUSES[value]}`}><i aria-hidden="true"/>{value}</span>;
}

function Sources({ entries = [] }) {
  return <ul className="cma-sources">{entries.map((source, index) => <li key={`${source.url}-${index}`}>
    <a href={source.url} target="_blank" rel="noreferrer"><span>{source.title}</span><ArrowUpRight size={14} aria-hidden="true"/></a>
    <time dateTime={source.date}>{source.date}</time>
  </li>)}</ul>;
}

function MapView({ points, selected, onSelect, region }) {
  const frame = useRef(null);
  const callbacks = useRef(onSelect);
  const [mapState, setMapState] = useState(null);
  const [error, setError] = useState(false);
  callbacks.current = onSelect;

  useEffect(() => {
    const controller = new AbortController();
    let map;
    let observer;
    async function initialize() {
      const { default: L } = await import('leaflet');
      if (controller.signal.aborted) return;
      map = L.map(frame.current, { zoomControl: false, scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.75, minZoom: 0, maxZoom: 9, maxBounds: [[-85, -235], [85, 235]], maxBoundsViscosity: 0.65 });
      const layer = L.layerGroup().addTo(map);
      map.fitBounds(WORLD, { animate: false });
      L.control.zoom({ position: 'topright', zoomInTitle: '放大', zoomOutTitle: '缩小' }).addTo(map);
      map.attributionControl.setPrefix(false);
      map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Natural Earth</a>');
      observer = new ResizeObserver(() => map.invalidateSize({ pan: false, debounceMoveend: true }));
      observer.observe(frame.current);
      setMapState({ L, map, layer });

      const response = await fetch('/data/model-lab-world.geojson', { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (controller.signal.aborted) return;
      L.geoJSON(data, {
        filter: feature => feature.properties?.ADM0_A3 !== 'ATA',
        interactive: false,
        style: feature => ({
          className: ['USA', 'CHN'].includes(feature.properties.ADM0_A3) || feature.properties.CONTINENT === 'Europe' ? 'cma-land cma-land-emphasis' : 'cma-land',
        }),
      }).addTo(map).bringToBack();
    }
    initialize().catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => {
      controller.abort();
      observer?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!mapState) return;
    const { L, map, layer } = mapState;
    const groups = new Map();
    points.forEach(project => {
      const key = pointKey(project);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(project);
    });
    layer.clearLayers();
    groups.forEach(group => {
      const active = group.find(entry => entry.id === selected?.id);
      const project = active ?? group[0];
      const sized = group.filter(comparable);
      const largest = Math.max(0, ...sized.map(entry => entry.value));
      const size = Math.round(15 + Math.min(19, Math.sqrt(largest) * 0.48));
      const icon = document.createElement('span');
      icon.className = `cma-marker-dot ${STATUSES[project.status]} ${sized.length ? '' : 'unscaled'} ${active ? 'selected' : ''}`;
      icon.style.setProperty('--pin-size', `${size}px`);
      icon.textContent = group.length > 1 ? `${group.length}` : '';
      const description = group.length === 1 ? `${label(project)} · ${project.metric} ${capacity(project)}` : `${project.location} · ${group.length} 条项目记录`;
      const tooltip = document.createElement('span');
      tooltip.textContent = description;
      const marker = L.marker([project.lat, project.lon], {
        icon: L.divIcon({ className: 'cma-marker', html: icon, iconSize: [40, 40], iconAnchor: [20, 20] }),
        title: description,
        alt: description,
        zIndexOffset: active ? 1000 : 0,
      }).addTo(layer);
      marker.getElement().setAttribute('aria-label', description);
      marker.on('click', () => callbacks.current(project.id, 'map'));
      marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -10], className: 'cma-map-tooltip' });
    });
    if (selected && hasPoint(selected) && !map.getBounds().pad(-0.12).contains([selected.lat, selected.lon])) {
      map.panTo([selected.lat, selected.lon], { animate: false });
    }
  }, [mapState, points, selected]);

  useEffect(() => {
    if (!mapState) return;
    const { map } = mapState;
    const regional = projects.filter(project => project.region === region && hasPoint(project));
    if (regional.length) {
      map.fitBounds(regional.map(project => [project.lat, project.lon]), { padding: [45, 35], maxZoom: 4, animate: false });
    } else {
      map.fitBounds(WORLD, { animate: false });
    }
  }, [mapState, region]);

  return <div className="cma-map-wrap">
    <div ref={frame} className="cma-map" aria-label="全球 AI 算力项目地图" role="region"/>
    <button type="button" className="cma-map-reset" onClick={() => mapState?.map.fitBounds(WORLD, { animate: false })}><Crosshair size={15} aria-hidden="true"/>全球视图</button>
    {error && <p className="cma-map-error" role="status">底图加载失败，项目点与明细仍可使用。</p>}
  </div>;
}

function Inspector({ project, nearby, onSelect, onClose, summary, year, inspectorRef }) {
  if (!project) return <aside className="cma-inspector cma-overview" ref={inspectorRef}>
    <div className="cma-eyebrow"><Crosshair size={15} aria-hidden="true"/>当前快照</div>
    <div className="cma-aside-metric"><span>{year === TODAY ? '公开披露的 IT 负载' : '按期累计 IT 负载'}</span><strong>{summary.hasIT ? number.format(summary.mw) : '—'} <small>MW</small></strong></div>
    {year !== TODAY && <dl className="cma-metric-breakdown"><div><dt>今日基线</dt><dd>{summary.live == null ? '—' : `${number.format(summary.live)} MW`}</dd></div><div><dt>按期拟新增</dt><dd>{summary.planned == null ? '—' : `${number.format(summary.planned)} MW`}</dd></div></dl>}
    <div className="cma-aside-grid"><div><strong>{summary.count}</strong><span>项目记录</span></div><div><strong>{summary.regions}</strong><span>覆盖地区</span></div></div>
    <p>{summary.comparableCount} 条记录可汇总为 IT 负载。其余记录保留原始单位或标记为未披露。</p>
    <a className="cma-text-link" href="#cma-projects">查看项目明细 <ArrowDown size={14} aria-hidden="true"/></a>
  </aside>;
  return <aside className="cma-inspector cma-project-inspector" ref={inspectorRef} tabIndex={-1} aria-label="项目详情">
    <div className="cma-inspector-bar"><div className="cma-eyebrow"><MapPin size={15} aria-hidden="true"/>{project.location || project.region}</div><button type="button" className="cma-icon-button" onClick={onClose} aria-label="关闭项目详情"><X size={18}/></button></div>
    <h3>{project.site}</h3>
    {project.phase && <p className="cma-phase">{project.phase}</p>}
    <div className="cma-project-highlight"><div><span>{project.metric}</span><strong>{capacity(project)}</strong></div><Status value={project.status}/></div>
    <dl className="cma-facts">
      <dt>投运窗口</dt><dd>{project.window || '未披露'}</dd>
      <dt>所属公司</dt><dd>{project.company || '未披露'}</dd>
      <dt>业主／开发</dt><dd>{project.owner || '未披露'}</dd>
      <dt>运营商</dt><dd>{project.operator || '未披露'}</dd>
      <dt>客户／租户</dt><dd>{project.tenant || '未披露'}</dd>
      <dt>投融资</dt><dd>{project.funding || '未披露'}</dd>
    </dl>
    {project.notes && <p className="cma-project-notes">{project.notes}</p>}
    {!!project.sources?.length && <><h4>来源</h4><Sources entries={project.sources}/></>}
    {nearby.length > 1 && <div className="cma-nearby"><h4>同一标记下的项目</h4>{nearby.map(entry => <button type="button" key={entry.id} aria-pressed={entry.id === project.id} onClick={() => onSelect(entry.id, 'nearby')}>{label(entry)}</button>)}</div>}
  </aside>;
}

function Timeline({ entries, selectedYear, onYear, onGroupSelect }) {
  const [group, setGroup] = useState(GROUPS[0]);
  const field = group === '地区' ? 'region' : 'company';
  const data = useMemo(() => snapshots.map(year => {
    const records = entries.filter(project => included(project, year) && comparable(project));
    const grouped = new Map();
    records.forEach(project => grouped.set(project[field], (grouped.get(project[field]) ?? 0) + project.value));
    return { year, grouped, total: total(records), disclosed: records.length > 0 };
  }), [entries, field]);
  const groups = [...new Set(data.flatMap(item => [...item.grouped.keys()]))];
  if (field === 'region') groups.sort((a, b) => REGIONS.indexOf(a) - REGIONS.indexOf(b));
  else groups.sort((a, b) => (data.at(-1).grouped.get(b) ?? 0) - (data.at(-1).grouped.get(a) ?? 0) || a.localeCompare(b, 'zh-CN'));
  const maximum = Math.max(1, ...data.map(item => item.total));
  const power = 10 ** Math.floor(Math.log10(maximum / 4));
  const step = Math.ceil(maximum / 4 / power) * power;
  const axisMax = step * 4;
  const color = name => {
    if (field === 'region') return COLORS[REGIONS.indexOf(name)];
    const index = groups.indexOf(name);
    return groups.length <= COLORS.length ? COLORS[index] : `hsl(${index * 137.508 % 360} 67% ${index % 2 ? 72 : 61}%)`;
  };

  return <section className="cma-section cma-timeline" aria-labelledby="cma-timeline-title">
    <div className="cma-section-head"><div><h2 id="cma-timeline-title">IT 负载容量趋势</h2><p>已投运容量为基线，未来栏为公开投运窗口如期兑现时的累计容量。</p></div>
      <div className="cma-segments" role="group" aria-label="趋势分组">{GROUPS.map(item => <button type="button" key={item} aria-pressed={item === group} onClick={() => setGroup(item)}>按{item}</button>)}</div>
    </div>
    <div className="cma-chart" role="group" aria-label={`按${group}分组的 IT 负载堆叠图，单位 MW`}>
      <div className="cma-axis"><strong>MW</strong>{[4, 3, 2, 1, 0].map(tick => <span key={tick}>{number.format(tick * step)}</span>)}</div>
      <div className="cma-plot">{data.map(item => <div key={item.year} className={`cma-plot-column ${item.year === selectedYear ? 'selected' : ''}`}>
        <div className="cma-plot-stack" style={{ '--total-height': `${item.total / axisMax * 100}%` }}>
          <span className="cma-chart-total">{item.disclosed ? number.format(item.total) : '—'}</span>
          {groups.filter(name => item.grouped.get(name) > 0).map(name => <button type="button" key={name} title={`${name} · ${number.format(item.grouped.get(name))} MW`} aria-label={`${dateLabel(item.year)} ${name} ${number.format(item.grouped.get(name))} MW，筛选`} onClick={() => onGroupSelect(field, name, item.year)} style={{ '--bar': color(name), height: `${item.grouped.get(name) / item.total * 100}%` }}/>) }
        </div>
        <button type="button" className="cma-plot-label" aria-pressed={item.year === selectedYear} onClick={() => onYear(item.year)}>{dateLabel(item.year)}</button>
      </div>)}</div>
    </div>
    {!!groups.length && <div className="cma-chart-legend" aria-label="容量分组">{groups.map(name => <button type="button" key={name} onClick={() => onGroupSelect(field, name)}><i style={{ background: color(name) }} aria-hidden="true"/>{name}</button>)}</div>}
    <p className="cma-section-note">仅汇总以 MW 披露的 IT 负载。部分在运项目以已交付或已计费的 IT 容量为依据，未测量实际用电或利用率。园区电力、签约供电、GPU 数量和未披露容量均在项目明细单列。</p>
  </section>;
}

function ProjectTable({ entries, selected, onSelect, empty }) {
  if (!entries.length) return <p className="cma-empty" role="status">{empty}</p>;
  return <table className="cma-table">
    <thead><tr><th scope="col">项目／位置</th><th scope="col">公司</th><th scope="col">披露容量</th><th scope="col">当前状态</th><th scope="col">投运窗口</th></tr></thead>
    <tbody>{entries.map(project => <tr key={project.id} className={selected === project.id ? 'selected' : ''}>
      <td><button type="button" className="cma-project-link" onClick={() => onSelect(project.id, 'table')}>{project.site}<ArrowUpRight size={13} aria-hidden="true"/></button><small>{[project.phase, project.location].filter(Boolean).join(' · ') || project.region}</small></td>
      <td><span className="cma-cell-label" aria-hidden="true">公司</span>{project.company}</td>
      <td><span className="cma-cell-label" aria-hidden="true">披露容量</span><strong>{capacity(project)}</strong><small>{project.metric}</small></td>
      <td><span className="cma-cell-label" aria-hidden="true">当前状态</span><Status value={project.status}/></td>
      <td><span className="cma-cell-label" aria-hidden="true">投运窗口</span>{project.window || '未披露'}</td>
    </tr>)}</tbody>
  </table>;
}

export default function ComputeAtlas() {
  const [year, setYear] = useState(TODAY);
  const [region, setRegion] = useState('');
  const [company, setCompany] = useState('');
  const [selection, setSelection] = useState(null);
  const inspector = useRef(null);
  const entries = useMemo(() => projects.filter(project => (!region || project.region === region) && (!company || project.company === company)), [region, company]);
  const active = useMemo(() => sorted(entries.filter(project => included(project, year))), [entries, year]);
  const points = useMemo(() => active.filter(hasPoint), [active]);
  const other = useMemo(() => sorted(entries.filter(project => !included(project, snapshots.at(-1)) && (project.year == null || project.year > snapshots.at(-1)))), [entries]);
  const detail = entries.find(project => project.id === selection?.id);
  const nearby = detail && hasPoint(detail) ? points.filter(project => pointKey(project) === pointKey(detail)) : [];
  const disclosed = active.filter(comparable);
  const live = disclosed.filter(project => included(project, TODAY));
  const planned = disclosed.filter(project => !included(project, TODAY));
  const summary = {
    count: active.length,
    regions: new Set(active.map(project => project.region)).size,
    mw: total(disclosed),
    hasIT: disclosed.length > 0,
    comparableCount: disclosed.length,
    live: live.length ? total(live) : null,
    planned: planned.length ? total(planned) : null,
  };

  useEffect(() => {
    const panel = inspector.current;
    if (!detail || !panel) return;
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
    if (selection.origin !== 'map' || window.matchMedia('(max-width: 760px)').matches) {
      panel.scrollIntoView({ block: 'start' });
    }
  }, [selection, detail]);

  const select = (id, origin) => setSelection({ id, origin });
  const changeYear = value => { setYear(value); setSelection(null); };
  const changeFilter = (field, value, targetYear) => {
    if (field === 'region') setRegion(value);
    else setCompany(value);
    if (targetYear) setYear(targetYear);
    setSelection(null);
  };

  return <article className="cma-report" lang="zh-CN">
    <header className="cma-header">
      <div className="cma-eyebrow"><Globe2 size={16} aria-hidden="true"/> Instap Research <span/> 算力基础设施</div>
      <h1>全球 AI 算力地图</h1>
      <p>追踪公开披露的 AI 算力项目、已投运容量与未来两年的交付窗口。</p>
      <div className="cma-dateline"><i aria-hidden="true"/> 截至 <time dateTime="2026-12-17">2026 年 12 月 17 日</time> · 北京时间</div>
      <p className="cma-sample-note">公开样本，非全球总量。无可比披露以 — 表示。</p>
    </header>

    <section className="cma-section cma-explorer" aria-labelledby="cma-map-title">
      <div className="cma-section-head cma-explorer-head"><div><h2 id="cma-map-title">项目分布</h2><p>{year === TODAY ? '今日快照展示已投运项目。' : `${year} 年末情景包括已投运项目及届时按公开时间表可投运的项目。`}</p></div>
        <div className="cma-segments cma-time" role="group" aria-label="快照日期">{snapshots.map(item => <button type="button" key={item} aria-pressed={item === year} onClick={() => changeYear(item)}>{dateLabel(item)}</button>)}</div>
      </div>
      <div className="cma-filters">
        <label>地区<span className="cma-select"><select value={region} onChange={event => changeFilter('region', event.target.value)} aria-label="按地区筛选"><option value="">全部地区</option>{REGIONS.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14} aria-hidden="true"/></span></label>
        <label>公司<span className="cma-select"><select value={company} onChange={event => changeFilter('company', event.target.value)} aria-label="按公司筛选"><option value="">全部公司</option>{companies.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14} aria-hidden="true"/></span></label>
        {(region || company) && <button type="button" className="cma-reset-filters" onClick={() => { setRegion(''); setCompany(''); setSelection(null); }}>清除筛选 <X size={14} aria-hidden="true"/></button>}
        <span className="cma-filter-count" role="status">{active.length} 条记录 · {points.length} 条可定位</span>
      </div>
      <div className="cma-map-layout">
        <MapView points={points} selected={detail} onSelect={select} region={region}/>
        <Inspector project={detail} nearby={nearby} onSelect={select} onClose={() => setSelection(null)} summary={summary} year={year} inspectorRef={inspector}/>
      </div>
      <div className="cma-map-legend">{statuses.map(status => <Status key={status} value={status}/>)}<p>圆大小参考同标记最大单项 IT 负载；菱形表示无可比 IT MW。标记位置为近似地点。</p></div>
    </section>

    <Timeline entries={entries} selectedYear={year} onYear={changeYear} onGroupSelect={changeFilter}/>

    <section id="cma-projects" className="cma-section cma-projects" aria-labelledby="cma-projects-title">
      <div className="cma-section-head"><div><h2 id="cma-projects-title">项目明细</h2><p>{dateLabel(year)}快照 · {active.length} 条公开记录</p></div><span className="cma-section-note">公司按项目主体归组。点击项目名称查看各方角色、资金与出处。</span></div>
      <ProjectTable entries={active} selected={detail?.id} onSelect={select} empty="当前快照与筛选条件下暂无记录。可切换日期或查看后续计划。"/>
    </section>

    <section className="cma-section cma-projects" aria-labelledby="cma-other-title">
      <div className="cma-section-head"><div><h2 id="cma-other-title">完整投运时间待定或晚于 2028 年</h2><p>{other.length} 条公开记录，单列于三档容量快照之外。</p></div></div>
      <ProjectTable entries={other} selected={detail?.id} onSelect={select} empty="当前筛选条件下暂无记录。"/>
    </section>

    <Research/>
  </article>;
}
