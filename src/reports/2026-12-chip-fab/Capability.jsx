import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { topics, topicById, grades, highlights, reference } from './capabilities.js';
import { stageTopics, sectorTopics, partTopics } from './capabilityData.js';
import { machines } from './atlas.js';
import { companies, categories } from './domestic.js';
import { verifiedFinancials } from './researchFinance.js';
import './capability.css';

const Open = createContext(null);
const groupNames = [...new Set(topics.map((t) => t.group))];
const examples = {
  p1: '华虹 · BCD + 闪存大规模出货',
  p9: '中微 · 低温刻蚀进入客户量产线',
  p10: '拓荆 · PECVD 扩大量产',
  p13: '盛美 · 高温单片清洗设备出货',
  p14: '华海清科 · CMP 批量验收',
  p7: '未见国产整机量产验收披露',
  p17: '成熟机型已销售，先进机型仍需验证',
  p54: '高速并测与客户认证仍待验证',
  p30: '沪硅 · 300 mm 量产，分规格看认证',
  p44: '常规封测有基础，高端多芯粒看良率',
  p41: '工业级供应不能推断电子级纯度',
  p22: '珂玛 · 单极卡盘小批量，多区加热初验',
  p19: '汉钟 · 部分真空泵已批量供货',
  p20: '恒运昌 · 新平台部分机型试产',
};
function Tile({ id, label, showText = false }) {
  const t = topicById[id],
    open = useContext(Open);
  return (
    <button
      className="cap-tile"
      data-grade={t.grade}
      onClick={() => open(id)}
      title={grades[t.grade][0] + ' · ' + t.cn}
    >
      <span>{label || t.label}</span>
      {showText && <small>{examples[t.id] || t.cn}</small>}
    </button>
  );
}
export function OverviewBench() {
  const [all, toggle] = useState(false);
  const [filter, set] = useState('');
  const visible = topics.filter((t) => !filter || filter === t.grade);
  return (
    <section className="cap-overview">
      <header>
        <h2>国产能力对照</h2>
        <small>按细分工艺判断 · 点击看依据</small>
        <button className="cap-toggle" aria-expanded={all} onClick={() => toggle(!all)}>
          {all ? '收起' : '全部 ' + topics.length + ' 项'} <ChevronDown size={14} />
        </button>
      </header>
      {!all ? (
        <div className="cap-summary">
          {highlights.map(([title, g, items]) => (
            <div key={title} data-grade={g}>
              <strong>{title}</strong>
              <div>
                {items.map(([id, name]) => (
                  <Tile key={id} id={id} label={name} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="cap-filters">
            {['', ...Object.keys(grades)].map((g) => (
              <button key={g} data-grade={g} aria-pressed={filter === g} onClick={() => set(g)}>
                {g ? grades[g][0] : '全部'} · {topics.filter((t) => !g || t.grade === g).length}
              </button>
            ))}
          </div>
          <p>
            {filter
              ? grades[filter][1]
              : '绿色表示相对强项，黄、橙、红分别表示局部突破、高端差距和量产待证。灰色表示暂无统一比较口径。'}{' '}
            评级按 2026 年 11 月专题整理，补充企业公告。数量为研究条目数，不代表市场份额。
          </p>
          {groupNames.map((group) => {
            const rows = visible.filter((t) => t.group === group);
            if (!rows.length) return null;
            return (
              <div className="cap-group" key={group}>
                <h3>{group}</h3>
                <div>
                  {rows.map((t) => (
                    <Tile key={t.id} id={t.id} showText />
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

export function LocalBench({ ids, title = '同类工艺 · 国内进展', compact = false }) {
  const open = useContext(Open);
  return (
    <div className={'cap-local' + (compact ? ' cap-short' : '')}>
      <h4>{title}</h4>
      {!ids.length && <small>暂缺该部件的独立对标资料。</small>}
      {ids.map((id) => {
        const t = topicById[id];
        return (
          <button key={id} data-grade={t.grade} onClick={() => open(id)}>
            <span className="cap-tag">{grades[t.grade][0]}</span>
            <span>
              {t.label}
              {!compact && <small>{examples[id] || t.cn}</small>}
            </span>
            <ChevronRight size={13} />
          </button>
        );
      })}
    </div>
  );
}
export function PartBench({ stage, part }) {
  const ids = partTopics(stage, part);
  return <LocalBench ids={ids} title="国内进展 · 相关技术" compact={ids.length > 1} />;
}

function Report({ topic: t, close, jump }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  const linked = Object.values(companies).filter(
    (c) => t.players.includes(c.symbol.slice(3)) || t.players.includes(c.name),
  );
  const equipment = Object.keys(verifiedFinancials)
    .filter((name) => t.players.includes(name))
    .map((name) => {
      const stage = machines.find(
        (s) => stageTopics[s.id].includes(t.id) && s.parts.some((p) => p.vendors.includes(name)),
      );
      if (!stage) return null;
      const p =
        stage.parts.find((x) => x.vendors.includes(name) && partTopics(stage, x).includes(t.id)) ||
        stage.parts.find((x) => x.vendors.includes(name));
      return [name, stage.id, stage.parts.indexOf(p) + 1];
    })
    .filter(Boolean);
  const targets = machines.filter((s) => stageTopics[s.id].includes(t.id));
  const sectors = categories.filter((c) => sectorTopics[c.id].includes(t.id));
  return (
    <dialog
      className="cap-dialog"
      ref={ref}
      data-grade={t.grade}
      aria-labelledby="cap-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <header>
          <small>{t.group}　/　国产能力对照</small>
          <button onClick={close} aria-label="关闭技术对照">
            <X size={20} />
          </button>
        </header>
        <h2 id="cap-title">
          {t.label} <span className="cap-tag">{grades[t.grade][0]}</span>
        </h2>
        <p>{grades[t.grade][1]}。判断限于标题所列技术范围。</p>
        <div className="cap-pair">
          <section>
            <h4>国内进展</h4>
            {t.cn}
          </section>
          <section>
            <h4>国际参照</h4>
            {t.world}
          </section>
        </div>
        {t.proof && (
          <>
            <h3>公开资料</h3>
            <p>{t.proof.fact}</p>
            <a target="_blank" rel="noreferrer" href={t.proof.url}>
              {t.proof.title} ↗
            </a>
          </>
        )}
        <h3>还需验证什么</h3>
        <p>{t.proof?.limit || t.why}</p>
        <h3>国内相关企业与机构</h3>
        <p>{t.players}</p>
        <div className="cap-actions">
          {linked.map((c) => (
            <button key={c.symbol} onClick={() => jump({ cn: c.sectors[0].id, stock: c.symbol })}>
              {c.name} · 档案 ↗
            </button>
          ))}
          {equipment.map(([company, step, part]) => (
            <button key={company} onClick={() => jump({ company, step, part })}>
              {company} · 财报 ↗
            </button>
          ))}
        </div>
        {(targets.length > 0 || sectors.length > 0) && (
          <>
            <h3>继续看相关工艺和产业</h3>
            <div className="cap-actions">
              {targets.map((s) => (
                <button
                  key={s.id}
                  onClick={() => jump({ step: s.id, open: 1, ...(s.meshes.length > 5 ? { detail: 1 } : {}) })}
                >
                  {s.name} · 3D
                </button>
              ))}
              {sectors.map((s) => (
                <button key={s.id} onClick={() => jump({ cn: s.id })}>
                  {s.name} · 企业
                </button>
              ))}
            </div>
          </>
        )}
        <footer>
          2026-11-24{' '}
          <a href={reference} target="_blank" rel="noreferrer">
            研究评级 ↗
          </a>{' '}
          · {t.evidence}。企业列名不表示已供货，海外厂区仅作工艺参照。未公开验证也不能据此判定没有相关能力。
          {t.sources
            .filter(([, url]) => url !== reference && url !== t.proof?.url)
            .map(([title, url]) => (
              <a href={url} key={url} target="_blank" rel="noreferrer">
                {title} ↗
              </a>
            ))}
        </footer>
      </article>
    </dialog>
  );
}

export function CapabilityProvider({ children, navigate }) {
  const [id, set] = useState(null);
  return (
    <Open.Provider value={set}>
      {children}
      {id && (
        <Report
          topic={topicById[id]}
          close={() => set(null)}
          jump={(params) => {
            set(null);
            navigate(params);
          }}
        />
      )}
    </Open.Provider>
  );
}
