import { useState, useEffect, useMemo } from 'react'
import Chart from './Chart'
import DateWindow from './DateWindow.jsx'
import { brandColor } from './brands'
import { canonicalRow } from './vendors.js'
import { change, frontier, number, protocol, unique } from './stats'
import Findings, { findings } from './Findings.jsx'
import Ladder from './Ladder.jsx'
import Relay from './Relay.jsx'
import Horizon from './Horizon.jsx'
import Domains from './Domains.jsx'
import { insights as computeInsights } from './insights.js'
import './tracker.css'
import './insights.css'

const groups = [
  ['综合', 'aa', 'eci', 'metr'],
  ['科研', 'erdos', 'physics', 'rsi'],
  ['机器人', 'behavior', 'table30', 'libero'],
  ['基准', 'bench'],
]
const refreshMode = {
  aa: '指定模型卡',
  metr: '归档复查',
  erdos: '标准预算榜',
  libero: 'Plus 榜单',
  behavior: '赛事榜单',
  table30: '真机榜单',
  bench: '基准汇编',
}
const titles = {
  aa: 'Artificial Analysis Intelligence Index',
  eci: 'Epoch Capabilities Index',
  metr: 'METR Time Horizon',
  erdos: 'FrontierMath Erdős',
  physics: 'FrontierPhysics',
  rsi: 'Vals RSI Index',
  behavior: 'BEHAVIOR-1K',
  table30: 'RoboChallenge Table30 V2',
  libero: 'LIBERO / Plus',
  bench: '前沿基准汇编',
}
const env = { digital: '数字任务', real: '真机', sim: '仿真' }
const kinds = { self: '自报', independent: '独立评测', unknown: '未披露' }
const local = (t) =>
  t ? new Date(t).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) : '暂无'
const dates = { release: '模型发布', evaluated: '测评', published: '成绩公布', submitted: '提交' }
const countDates = (rows, key) => rows.filter((r) => r[key]).length
const unitName = (u) =>
  ({ 'solved/68': '题 / 68', minutes: '分钟', points: '分', 'index points': '指数点', index: '指数' })[u] || u
const guidance = {
  aa: '模型卡与公开文章中的选录值。不同版本不可直接比较，未接入完整商业榜单。',
  eci: '回溯评分随官方模型重新拟合而变化。各模型的置信区间可在 Epoch 原始数据中查阅。',
  metr: '官方图表已于 2026 年 9 月停止更新，现每日复查归档。50% 与 80% 表示任务成功概率，纵轴为人类完成相应任务所需的分钟数。超过 16 小时的估计可靠性较低。',
  erdos: '纵轴为 68 题中解出的题数。每题预算、尝试次数及多智能体策略分开统计。',
  physics: '原论文、审计榜与复现实验的任务集合和评分规则可能不同，请先选择协议。',
  rsi: '指数越高，模型在限定时间内改进研究代码的表现越好。部分模型使用备用结果，详见设置。',
  behavior: '仿真家庭任务。Q 分数衡量部分进度，完整任务成功率另列。未公开模型名时显示参赛团队。',
  table30: '真机桌面操作。成功率与进度分分列，完整测试和部分任务分开统计。',
  libero:
    '仿真操作成功率。原版四套任务与 Plus 扰动测试分别统计，七维平均与按样本汇总分列，汇总方式未核实的记录只展示散点。',
  bench:
    '多个公开基准的逐模型成绩汇编，每个基准一种协议，纵轴为得分百分比。标为「历史」的基准已饱和、停更或被新版取代，仍保留用于观察接力。',
}

function Explorer({ source, id, end, status = {} }) {
  const [scope, setScope] = useState('')
  const [axis, setAxis] = useState('')
  const [group, setGroup] = useState('vendor')
  const [selected, select] = useState([])
  const [kind, setKind] = useState('')
  const [query, search] = useState('')
  const [line, toggle] = useState(true)
  const [trends, showTrends] = useState(true)
  const [range, setRange] = useState(null)
  const [picked, pick] = useState(null)
  const [bestOnly, setBestOnly] = useState(false)
  const all = source.rows.map((r) => ({ ...canonicalRow(r), rawVendor: r.vendor }))
  const options = unique(all.map(protocol))
  const historical = (k) => status[k.split('|')[0]] === 'historical'
  const active = options.filter((k) => !historical(k))
  const current =
    scope ||
    active.find(
      (k) =>
        (id === 'aa' && k.includes('v5.1|')) ||
        (id === 'table30' && /V2 · 30 tasks · success/.test(k)) ||
        (id === 'behavior' && /2026.*public.*Q-score/.test(k)) ||
        (id === 'metr' && /^Time Horizon 2 .*50%/.test(k)) ||
        (id === 'bench' && k.startsWith('GPQA Diamond|')),
    ) ||
    active[0] ||
    options[0]
  const pool = all.filter((r) => protocol(r) === current)
  const time =
    axis ||
    Object.keys(dates).sort((a, b) => {
      const coverage = (key) => unique(pool.map((r) => r[key]).filter(Boolean)).length
      return coverage(b) - coverage(a) || countDates(pool, b) - countDates(pool, a)
    })[0]
  const names = unique(pool.map((r) => r[group]))
  const color = (row) => brandColor(row, group)
  // Keep the overview domain stable while selecting particular series.
  const domain = pool.map((r) => Date.parse(r[time])).filter((t) => t <= end)
  const min = domain.length ? Math.min(...domain) : 0
  const max = domain.length ? Math.max(...domain) : 0
  const [start, until] = range || [min, max]
  const inWindow = (r) => Date.parse(r.date) >= start && Date.parse(r.date) <= until
  const rows = pool
    .filter(
      (r) =>
        (!selected.length || selected.includes(r[group])) &&
        (!kind || kind === r.kind) &&
        [r.model, r.vendor, r.rawVendor, r.family].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    )
    .map((r) => ({ ...r, date: r[time] }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.score - a.score)
  const dated = rows.filter((r) => r.date && Date.parse(r.date) <= end)
  const visible = dated.filter(inWindow)
  const steps = frontier(dated)
  const comparable = !/partial coverage|aggregation unverified/.test(current)
  const record = comparable ? steps.filter((r) => Date.parse(r.date) <= until).at(-1) : null
  const focus =
    rows.find(
      (r) =>
        picked &&
        r.url === picked.url &&
        r.model === picked.model &&
        r.settings === picked.settings &&
        r.date === picked.date &&
        r.score === picked.score,
    ) ||
    (record && inWindow(record) ? record : visible[0]) ||
    (!range || (start === min && until === max) ? rows[0] : null)
  const reset = () => {
    setBestOnly(false)
    select([])
    search('')
    setKind('')
    pick(null)
    setRange(null)
  }
  return (
    <section className="track-panel">
      <div className="track-between">
        <h2>
          {titles[id]}
          {historical(current) && <span className="track-badge">历史</span>}
        </h2>
        <small>
          {all.length} 条实测 · {options.length} 种口径
        </small>
      </div>
      <p>{guidance[id]}</p>
      {source.error && (
        <p className="track-alert">
          采集异常（{source.error}） · 上次成功 {local(source.success)}，保留已有记录。
        </p>
      )}
      {!!all.length && (
        <>
          <div className="track-controls">
            <label>
              协议与单位
              <select
                value={current}
                onChange={(e) => {
                  setScope(e.target.value)
                  setAxis('')
                  reset()
                }}
              >
                {options.map((o) => {
                  const r = all.find((r) => protocol(r) === o)
                  return (
                    <option key={o} value={o}>
                      {historical(o) ? '［历史］' : ''}{r.protocol} · {unitName(r.unit)} · {env[r.environment]}
                    </option>
                  )
                })}
              </select>
            </label>
            <label>
              时间轴
              <select
                value={time}
                onChange={(e) => {
                  setAxis(e.target.value)
                  setRange(null)
                  pick(null)
                }}
              >
                {Object.entries(dates).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v} ({countDates(pool, k)})
                  </option>
                ))}
              </select>
            </label>
            <label>
              评测方
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="">全部</option>
                {Object.entries(kinds).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              筛选
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="厂商、模型或系列"
              />
            </label>
          </div>
          <div className="track-between">
            <div>
              {['vendor', 'family'].map((g) => (
                <button
                  key={g}
                  aria-pressed={group === g}
                  onClick={() => {
                    setGroup(g)
                    select([])
                  }}
                >
                  {g === 'vendor' ? '按厂商' : '按模型族'}
                </button>
              ))}
              <button onClick={reset}>重置</button>
            </div>
            <div className="track-switches">
              <label><input type="checkbox" disabled={!comparable} checked={bestOnly && comparable}
                onChange={e=>{setBestOnly(e.target.checked);pick(null)}} /> 每家只看最强</label>
              <label>
                <input
                  type="checkbox"
                  disabled={!comparable || bestOnly}
                  checked={trends && comparable && !bestOnly}
                  onChange={() => showTrends(!trends)}
                />{' '}
                平滑趋势
              </label>
              <label>
                <input
                  type="checkbox"
                  disabled={!comparable || bestOnly}
                  checked={line && comparable && !bestOnly}
                  onChange={() => toggle(!line)}
                />{' '}
                <span style={{ color: '#f8d281' }}>━ 前沿纪录</span>
              </label>
            </div>
          </div>
          <div className="track-keys">
            {names.map((name) => (
              <button
                key={name}
                style={{ opacity: !selected.length || selected.includes(name) ? 1 : 0.8 }}
                aria-pressed={selected.includes(name)}
                onClick={() =>
                  select(selected.includes(name) ? selected.filter((v) => v !== name) : [...selected, name])
                }
              >
                <span style={{ color: color(pool.find((r) => r[group] === name)) }}>● </span>
                {name}
              </button>
            ))}
          </div>
          <div className="track-stats">
            <div>
              前沿纪录 · {unitName(pool[0].unit)}
              <strong>{record ? number(record.score) : '—'}</strong>
              <small>{record?.model || (comparable ? '缺少日期' : '口径不可比')}</small>
            </div>
            {[90, 180].map((d) => {
              const delta = comparable && change(steps, until, d)
              return (
                <div key={d}>
                  {d} 日变化<strong>{delta ? '+' + number(delta.diff) : '—'}</strong>
                  <small>
                    {delta ? '+' + number(delta.speed) + ' / 30 日' : comparable ? '基线不足' : '不计算'}
                  </small>
                </div>
              )
            })}
          </div>
          <Chart
            key={current + time}
            start={domain.length ? start : null}
            end={domain.length ? until : null}
            group={group}
            bestOnly={bestOnly && comparable}
            showTrends={trends && comparable && !bestOnly}
            rows={dated}
            steps={steps}
            color={color}
            showLine={line && comparable && !bestOnly}
            onPick={pick}
          />
          {domain.length > 0 && (
            <DateWindow
              key={'window-' + current + time}
              min={min}
              max={max}
              start={start}
              end={until}
              rows={dated}
              color={color}
              onChange={(value) => {
                setRange(value)
                pick(null)
              }}
            />
          )}
          <p className="track-caption">
            {pool[0].protocol} · {env[pool[0].environment]} · 按{dates[time]}日绘制，窗口内 {visible.length}{' '}
            条，筛选后共 {rows.length} 条。
            {comparable && trends && !bestOnly && '曲线连接各组同日最高实测值，只有圆点代表实测。'}
            点击圆点查看出处。
          </p>
          {focus && (
            <article>
              <b style={{ color: color(focus) }}>
                {focus.model}　{number(focus.score)} {unitName(focus.unit)}
              </b>{' '}
              · {focus.vendor} / {focus.family} · {kinds[focus.kind]}
              <p>
                发布 {focus.release || '—'}　测评 {focus.evaluated || '—'}　公布 {focus.published || '—'}
                　提交 {focus.submitted || '—'}　抓取 {local(focus.fetched)}
              </p>
              <p>
                {focus.attribution && <>{focus.attribution}　</>}
                {focus.version || focus.protocol} · {focus.settings || '推理设置未披露'}　
                <a href={focus.url} target="_blank" rel="noreferrer">
                  {new URL(focus.url).host} ↗
                </a>
              </p>
            </article>
          )}
          <details>
            <summary>全部筛选结果与出处 · {rows.length} 条</summary>
            <div className="track-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      '模型',
                      '成绩',
                      '厂商 / 模型族',
                      '发布日期',
                      '测评日期',
                      '公布日期',
                      '提交日期',
                      '设置',
                      '评测方',
                      '抓取时间（北京）',
                      '出处',
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <button onClick={() => pick(r)}>{r.model}</button>
                      </td>
                      <td>
                        {r.score} {unitName(r.unit)}
                      </td>
                      <td>
                        {r.vendor} / {r.family}
                      </td>
                      <td>{r.release || '—'}</td>
                      <td>{r.evaluated || '—'}</td>
                      <td>{r.published || '—'}</td>
                      <td>{r.submitted || '—'}</td>
                      <td>{r.settings || '—'}</td>
                      <td>{kinds[r.kind]}</td>
                      <td>{local(r.fetched)}</td>
                      <td>
                        <a href={r.url} target="_blank" rel="noreferrer">
                          原文 ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}

export default function Tracker() {
  const [id, choose] = useState('eci')
  const [data, setData] = useState()
  useEffect(() => {
    async function read(path) {
      const response = await fetch(path, { cache: 'no-store' })
      if (!response.ok) throw Error()
      const doc = await response.json()
      if (!Object.keys(titles).every((k) => Array.isArray(doc.sources[k]?.rows))) throw Error()
      return doc
    }
    read('/scripts/ai-tracker.json')
      .catch(async () => ({ ...(await read('/data/ai-tracker.json')), backup: true }))
      .then(setData)
      .catch(() => setData(null))
  }, [])
  // ?asOf=YYYY-MM-DD replays the insight charts as of an earlier date (video frames).
  const asOf = useMemo(() => {
    const wanted = new URLSearchParams(window.location.search).get('asOf')
    const latest = data?.updated?.slice(0, 10)
    return /^\d{4}-\d{2}-\d{2}$/.test(wanted || '') && (!latest || wanted <= latest) ? wanted : latest
  }, [data])
  const found = useMemo(() => {
    if (!data || !asOf) return null
    try {
      return computeInsights(data, asOf)
    } catch (error) {
      console.warn('insights unavailable', error)
      return null
    }
  }, [data, asOf])
  return (
    <div className="tracker" lang="zh-CN">
      <header className="track-between">
        <div>
          <small>INSTAP RESEARCH　 /　 BENCHMARKS</small>
          <h1>AI 能力追踪</h1>
        </div>
        {data && (
          <p>
            北京时间 {local(data.updated)}
            <br />
            {data.backup ? '正在使用随站快照' : '每日 08:00 采集'} ·{' '}
            <a href="#tracker-health">查看更新状态 ↓</a>
          </p>
        )}
      </header>
      {found && (
        <>
          {findings(found).length > 0 && <p className="insight-lead">
            以下结论均由页面数据在打开时实时计算（截至 {asOf}）：前沿上升多快、中国落后多久、模型能独立完成多长的任务，以及旧基准如何被新基准接替。
          </p>}
          <Findings insights={found} />
          <Ladder insights={found} asOf={asOf} />
          <Relay insights={found} asOf={asOf} />
          <Horizon insights={found} metrRows={data.sources.metr.rows} asOf={asOf} />
          <Domains insights={found} />
        </>
      )}
      <h2 className="insight-section-title" id="tracker-explorer">数据浏览</h2>
      <div className="track-layout">
        <aside>
          {groups.map(([name, ...ids], i) => (
            <section key={name}>
              <h3>
                0{i + 1}　{name}
              </h3>
              {ids.map((k) => (
                <button key={k} aria-pressed={id === k} onClick={() => choose(k)}>
                  {titles[k]}
                  {data?.sources[k].error ? ' ⚠' : ''}
                </button>
              ))}
            </section>
          ))}
        </aside>
        {data ? (
          <Explorer
            key={id}
            id={id}
            source={data.sources[id]}
            status={data.protocol_status?.[id]}
            end={Date.parse(data.sources[id].success || data.updated)}
          />
        ) : (
          <p>{data === null ? '读取失败，请刷新重试。' : '正在读取历史成绩…'}</p>
        )}
      </div>
      <section className="track-panel" id="tracker-health">
        <h2>数据与口径</h2>
        <p>
          快捷范围以当前协议在所选时间轴上的最新数据日为终点。平滑线只辅助观察，按组连接窗口内相邻日期的最高实测值，不参与统计。金色阶梯沿用窗口前已创下的纪录，横线表示纪录保持。变化为窗口结束日与
          90 或 180 天前的纪录之差，速度按每 30 日折算，百分比以百分点计。缺少基线显示
          —。模型发布时间轴会把后续评测归到模型发布日。
        </p>
        <p>
          未知日期不参与相应时间轴。不同设置可能影响成绩，请结合明细解读。历史缺口会影响纪录和速度，未观测到新纪录不代表能力停滞。Epoch
          AI 与 METR 数据按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>{' '}
          整理、筛选与换算。
        </p>
        {data && (
          <div className="track-scroll">
            <table>
              <thead>
                <tr>
                  <th>数据源</th>
                  <th>最近成功（北京）</th>
                  <th>累计记录</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(titles).map(([k, name]) => {
                  const s = data.sources[k]
                  return (
                    <tr key={k}>
                      <td>{name}</td>
                      <td>{local(s.success)}</td>
                      <td>{s.rows.length}</td>
                      <td className={s.error || !s.success ? 'track-alert' : ''}>
                        {s.error ||
                          (!s.success
                            ? '尚未成功采集'
                            : Date.now() - Date.parse(s.success) > 36 * 3600000
                            ? '超过 36 小时未更新'
                            : (refreshMode[k] || '公开数据') + ' · 成功')}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
