import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Play, Pause, ArrowRight, ExternalLink } from 'lucide-react';
import FactoryMap from './FactoryMap.jsx';
import { sites, edges, route } from './factoryData.js';
import { stages } from './catalog.js';
import { OverviewBench, LocalBench } from './Capability.jsx';
import { siteTopics } from './capabilityData.js';
import './panorama.css';

const lookup = new Map(sites.map((s) => [s.id, s]));
const levels = { site: '厂址披露', company: '公司披露', process: '工艺示意' };

export default function Panorama({ params, update, openStage }) {
  const site = lookup.get(params.get('site')) ?? lookup.get(route[0]);
  const mode = params.get('evidence') === 'site' ? 'site' : params.has('evidence') ? '1' : '';
  const verifiedOnly = Boolean(mode);
  const visibleEdges = mode === 'site' ? edges.filter((e) => e.level === 'site') : edges;
  const [playing, play] = useState(false);
  const cursor = route.indexOf(site.id);
  const panel = useRef(null);
  const related = visibleEdges.filter(
    (e) => (!verifiedOnly || e.level !== 'process') && [e.from, e.to].includes(site.id),
  );
  function choose(id, auto = false, filter = mode) {
    if (!auto) play(false);
    update({ site: id, ...(filter ? { evidence: filter } : {}) }, { replace: auto });
  }
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [site.id]);
  useEffect(() => {
    if (!playing) return;
    if (cursor === route.length - 1 || cursor < 0 || verifiedOnly) {
      play(false);
      return;
    }
    const timer = setTimeout(() => choose(route[cursor + 1], true), 5000);
    return () => clearTimeout(timer);
  }, [playing, cursor, verifiedOnly]);
  function start() {
    if (playing) {
      play(false);
      return;
    }
    if (verifiedOnly || cursor < 0 || cursor === route.length - 1) choose(route[0], true, false);
    play(true);
  }
  const navigate = (id) => choose(id);
  const upstream = ['silicon', 'quartzite'].includes(site.id);
  return (
    <>
      <OverviewBench />
      <section className="fp-wrap" aria-label="工厂与供应链全景">
        <div className="fp-stage">
          <div className="fp-key">
            {Object.entries(levels).map(([level, name]) => (
              <span
                key={level}
                data-level={level}
                className={
                  verifiedOnly && (level === 'process' || (mode === 'site' && level === 'company'))
                    ? 'fp-dim'
                    : ''
                }
              >
                {name}
              </span>
            ))}
            <select
              aria-label="筛选连线依据"
              value={mode}
              onChange={(e) => choose(site.id, false, e.target.value)}
            >
              <option value="">全部连线 · {edges.length}</option>
              <option value="1">仅看披露 · {edges.filter((e) => e.level !== 'process').length}</option>
              <option value="site">仅厂址披露 · {edges.filter((e) => e.level === 'site').length}</option>
            </select>
          </div>
          <div className="fp-art">
            <FactoryMap
              sites={sites}
              edges={visibleEdges}
              selected={site.id}
              onSelect={navigate}
              verifiedOnly={verifiedOnly}
            />
          </div>
          <div className="fp-tour">
            <button onClick={start} aria-label={playing ? '暂停导览' : '播放工艺导览'}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? '暂停' : '沿线导览'}
            </button>
            {!verifiedOnly && cursor < 0 ? (
              <small>{site.short} · 支线</small>
            ) : verifiedOnly ? (
              <small>已隐藏工艺示意线。播放导览会恢复示意线。</small>
            ) : (
              <div className="fp-progress">
                {route.map((id, i) => (
                  <button
                    key={id}
                    onClick={() => choose(id)}
                    aria-current={id === site.id ? 'step' : undefined}
                  >
                    <b>{i + 1}</b>
                    {lookup.get(id).short}
                  </button>
                ))}
              </div>
            )}
            <button
              title="上一站"
              aria-label="导览上一站"
              disabled={cursor <= 0 || verifiedOnly}
              onClick={() => choose(route[cursor - 1])}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              title="下一站"
              aria-label="导览下一站"
              disabled={cursor === route.length - 1 || verifiedOnly}
              onClick={() => choose(route[cursor + 1])}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
        <aside className="fp-panel" ref={panel} aria-live="polite">
          <div className="fp-loc">
            <MapPin size={14} />
            {site.city}
          </div>
          <h2>{site.name}</h2>
          <p>
            {site.company} · {site.kind}
          </p>
          <LocalBench title="同类工艺的国内进展" ids={siteTopics[site.id]} />
          <div className="fp-io">
            <span>
              <small>投入</small>
              {site.input}
            </span>
            <ArrowRight size={18} />
            <span>
              <small>产出</small>
              {site.output}
            </span>
          </div>
          <h3>{site.id === 'quartzite' ? '采矿与选料' : '厂内工序'}</h3>
          <ol>
            {site.processes.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ol>
          {!!site.steps.length && (
            <>
              <h3>{upstream ? '后续工序 · 多晶硅提纯设备' : '相关设备示意'}</h3>
              <div className="fp-steps">
                {site.steps.map((id) => (
                  <button key={id} onClick={() => openStage(id, site.id)}>
                    {stages.find((s) => s.id === id).name} <ChevronRight size={12} />
                  </button>
                ))}
              </div>
            </>
          )}
          <h3>上下游关系</h3>
          {!related.length && <p>当前没有可显示的披露连线。选择「全部连线」可查看工艺衔接。</p>}
          {related.map((edge, i) => (
            <div className="fp-edge" key={i}>
              <button onClick={() => choose(edge.from === site.id ? edge.to : edge.from)}>
                {lookup.get(edge.from).short} → {lookup.get(edge.to).short}
                <ChevronRight size={14} />
              </button>
              <p>
                <b data-level={edge.level}>{levels[edge.level]}</b> {edge.label}
              </p>
              <p>{edge.note}</p>
              {edge.url && (
                <a href={edge.url} target="_blank" rel="noreferrer">
                  {edge.level === 'process' ? '工艺资料' : '关系来源'} <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
          <h3>厂址与生产资料</h3>
          {site.sources.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              {s.title} ↗
            </a>
          ))}
        </aside>
      </section>
      <p className="fab-note">
        园区按工艺排布，位置、建筑与距离为模拟示意。导览串联的是代表性工序，不能据此追溯同一批芯片。厂址披露按原文区分交付、协议和验证，公司披露不指定两端工厂。设备模型用于解释工艺，不代表该厂已安装对应机型。
      </p>
      <details className="fp-ledger">
        <summary>逐条核对厂际运输、合同与合作依据</summary>
        {edges
          .filter((e) => e.level !== 'process')
          .map((e) => (
            <div className="fp-edge" key={e.from + e.to}>
              <button
                onClick={() => {
                  choose(e.from, false, e.level === 'site' ? 'site' : '1');
                  document.querySelector('.fp-wrap')?.scrollIntoView();
                }}
              >
                {lookup.get(e.from).short} → {lookup.get(e.to).short} ↗
              </button>
              <p>
                <b data-level={e.level}>{levels[e.level]}</b>　{e.label}　{e.note}
              </p>
              <a href={e.url} target="_blank" rel="noreferrer">
                披露原文 ↗
              </a>
            </div>
          ))}
      </details>
      <section className="fp-directory">
        <h2>工厂索引</h2>
        <div>
          {sites.map((s) => (
            <button
              key={s.id}
              aria-pressed={site.id === s.id}
              onClick={() => {
                choose(s.id);
                document.querySelector('.fp-wrap')?.scrollIntoView();
              }}
            >
              <small>{s.city}</small>
              <strong>{s.name}</strong>
              <span>{s.output}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
