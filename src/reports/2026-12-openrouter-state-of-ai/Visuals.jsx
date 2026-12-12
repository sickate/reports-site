import React, { useId, useState } from 'react';
import data from './data.json';

const f = data.figures;
const purple = '#ac8aff', blue = '#62aaff', pink = '#ff82b7', mint = '#51ded1';
const keys = [['Agent', purple], ['混合', pink], ['人类', blue]];
const pct = v => (100 * v).toFixed(1) + '%';
const num = v => Math.round(v).toLocaleString('en-US');
const pos = n => n * 100 + '%';

// Decorative engraving, independent of the data graphics.
export function Ribbon() {
  return <svg className="or-art" viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="or-ink" x1="0" x2="1" y1=".3" y2=".45">
        {['#5267fb','#4c97ff','#8767ff','#e29aff','#ff73bc','#a46fff'].map((c,i) =>
          <stop key={c} offset={i/5} stopColor={c}/>)}
      </linearGradient>
      <pattern id="or-dots" width="21" height="21" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".85" fill="#afa6ff" opacity=".32"/>
      </pattern>
    </defs>
    <rect width="800" height="400" fill="url(#or-dots)"/>
    {[0,1].map(k => <g key={k} fill="none" stroke="url(#or-ink)">
      {Array.from({length: 94}, (_,i) => {
        const a = i / 93;
        const d = k
          ? `M-30 ${260+a*100} C200 ${405-a*190} 264 ${-100+a*430} 460 ${157+a*95} S705 ${465-a*410} 865 ${148+a*55}`
          : `M-30 ${308-a*45} C220 ${380-a*270} 282 ${70+a*435} 487 ${192-a*85} S710 ${34+a*377} 871 ${136+a*70}`;
        return <path key={i} d={d} opacity={k ? .44 : .83} strokeWidth={i%9 ? .85 : 1.5}
          strokeDasharray={k ? '1.4 3.4' : undefined}/>;
      })}
    </g>)}
  </svg>;
}

function Switch({items, value, change}) {
  return <div className="or-switch">{items.map((s,i) =>
    <button key={s} aria-pressed={value===i} onClick={() => change(i)}>{s}</button>)}</div>;
}

// One focusable native range covers the plot. Every step selects a source observation.
function Cursor({label, dates, index, set, value, bars}) {
  return <input type="range" aria-label={label} min="0" max={dates.length-1} value={index}
    aria-valuetext={dates[index] + ' ' + value}
    onChange={e => set(Number(e.target.value))}
    onPointerMove={e => {
      if (e.pointerType !== 'mouse') return;
      const box = e.currentTarget.getBoundingClientRect();
      set(Math.max(0, Math.min(dates.length-1, Math.floor((e.clientX-box.left)/box.width*(dates.length-(bars?0:1))+(bars?0:.5)))));
    }}/>;
}

function Dates({dates,bars,axisTick}) {
  return <div className="or-dates">{[0,.25,.5,.75,1].map(t => {
    const i = Math.round(t*(dates.length-1));
    return <span key={t} style={{left:pos(bars?(i+.5)/dates.length:i/(dates.length-1)),transform:'translateX(-'+t*100+'%)'}}>{axisTick ? axisTick(i) : dates[i].slice(0,7).replace('-','.')}</span>;
  })}</div>;
}

function Plot({label, dates, rows, max, format, tick, bars=false, stack=false, marker, selected, select, axisTick}) {
  const id = useId().replace(/:/g,'');
  const last = dates.length-1;
  const [local,setLocal] = useState(last);
  const i = selected ?? local, set = select ?? setLocal;
  const x = n => bars ? (n+.5)/(last+1) : n/last;
  const y = v => 1-v/max;
  const read = v => v == null ? '无数据' : format(v);
  const summary = rows.map(([name,,vs]) => name+' '+read(vs[i])).join('，');
  return <>
    <div className="or-read">{axisTick ? <span>{dates[i]}</span> : <time>{dates[i]}</time>}{rows.map(([name,c,vs]) =>
      <span key={name}><i style={{background:c}}/>{name} <b style={{color:c}}>{read(vs[i])}</b></span>)}</div>
    <div className="or-plot">
      {[0,.25,.5,.75,1].map(t => <div key={t} className="or-grid" style={{top:pos(1-t)}}><span>{tick(t*max)}</span></div>)}
      <svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
        {stack && <rect width="1000" height="300" fill={pink} opacity=".75"/>}
        {rows.map(([name,c,vs,dashed],j) => {
          if (stack && j) return null;
          if (bars) return <g key={name}>{vs.map((v,n) => {
            const base = rows.slice(0,j).reduce((s,r) => s+r[2][n],0);
            return <rect key={n} x={x(n)*1000-375/(last+1)} y={y(base+v)*300} width={750/(last+1)} height={300*v/max} fill={c}/>;
          })}</g>;
          const runs = [];
          vs.forEach((v,n) => {
            if (v == null) return;
            if (vs[n-1] == null) runs.push([]);
            runs.at(-1).push(n);
          });
          return <g key={name}>
            <defs><linearGradient id={id+j} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={c} stopOpacity={j ? .12 : .42}/><stop offset="1" stopColor={c} stopOpacity=".01"/>
            </linearGradient></defs>
            {runs.map(run => {
              const points = run.map(n => x(n)*1000+','+y(vs[n])*300).join(' ');
              return <React.Fragment key={run[0]}>
                {!dashed && <polygon fill={stack ? mint : `url(#${id+j})`} opacity={stack ? .85 : 1}
                  points={`${x(run[0])*1000},300 ${points} ${x(run.at(-1))*1000},300`}/>}
                <polyline points={points} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round"
                  strokeDasharray={dashed ? '6 5' : undefined} vectorEffect="non-scaling-stroke"/>
              </React.Fragment>;
            })}
          </g>;
        })}
      </svg>
      {marker && <div className={dates.indexOf(marker[0])<last/2 ? "or-marker or-left" : "or-marker"} style={{left:pos(x(dates.indexOf(marker[0])))}}><span>{marker[1]}</span></div>}
      <div className="or-guide" style={{left:pos(x(i))}}/>
      {!bars && rows.slice(0,stack?1:rows.length).map(([name,c,vs]) => vs[i] != null &&
        <i key={name} style={{left:pos(x(i)),top:pos(y(vs[i])),background:c}}/>)}
      <Cursor {...{dates,index:i,set,label,bars,value:summary}}/>
      <Dates dates={dates} bars={bars} axisTick={axisTick}/>
    </div>
  </>;
}

export function Growth() {
  const [mode,set] = useState(0);
  const chart = f['II.1'];
  const [before,now] = chart.panels[mode].series.map(s=>s.pts);
  const [,a,b] = chart.tiles[mode];
  const cumulative = mode >= 2;
  const title = ['每周 Token 量','每周请求数','首次出现流量的模型累计数','新增端点累计数'][mode];
  const unit = ['万亿','亿次','款','个'][mode];
  const scale = [1e12,1e8,1,1][mode];
  const weeks = [...new Set([...before,...now].map(p=>p[0]))].sort((a,b)=>a-b);
  const [i,select] = useState(weeks.length-1);
  const pointMaps = [now,before].map(points => new Map(points.map(p=>[p[0],p])));
  const dates = weeks.map(week => cumulative ? '周序 '+week : pointMaps[0].get(week)[2]);
  const rows = pointMaps.map((points,j) => [j?'上期':'本期',j?blue:purple,weeks.map(week => {
    const point = points.get(week);
    return point && point[1]/scale;
  })]);
  const format = v => (cumulative ? num(v) : v.toFixed(2))+' '+unit;
  return <>
    <div className="or-tools"><strong>{title}<small> / {unit}</small></strong>
      <Switch items={['Token 用量','请求次数','新增模型','新增端点']} value={mode} change={set}/></div>
    <div className="or-growth">
      <aside><em>{(b/a).toFixed(1)}×</em><p>{cumulative?'两期各自末次累计值之比':'本期总量 / 上期总量'}</p>
        {rows.map(([name,color,values],j) => <div key={name}><i style={{background:color}}/>{name}{' '}
          {cumulative ? dates[i] : pointMaps[j].get(weeks[i])[2]}
          <b>{values[i] == null ? '无数据' : format(values[i])}</b>
        </div>)}
      </aside>
      <div className="or-trend">
        {cumulative && <small>横轴为原图周序</small>}
        <Plot key={mode} label={title+'，逐周比较本期与上期'} dates={dates} rows={rows}
          max={[280,120,600,2800][mode]} tick={num} format={format}
          axisTick={cumulative ? index=>weeks[index] : undefined}
          marker={!mode && ['2026-09-28','单周超过上期全年']} selected={i} select={select}/>
      </div>
    </div>
  </>;
}

export function Agents() {
  const s = f['III.1'];
  const [m,set] = useState(0);
  const totals = s.x.map((_,i)=>s.series.reduce((sum,r)=>sum+r.vals[i],0));
  return <>
    <div className="or-tools"><strong>每周 Token 用量{!m && <small> / 万亿</small>}</strong><Switch items={['总量','占比']} value={m} change={set}/></div>
    <Plot label="各类密钥每周用量" dates={s.x} bars={!!m} marker={!m && ['2026-02-02','02.02 · 首次超过人类']} rows={keys.map(([name,c],j)=>[name,c,s.series[j].vals.map((v,i)=>v/(m?totals[i]:1e12))])}
      max={m?1:240} tick={n=>m?num(n*100)+'%':num(n)} format={m?pct:v=>v.toFixed(1)+' 万亿'}/>
  </>;
}

export function Lengths() {
  const panels = f['III.4'].panels;
  const [active, setActive] = useState(0);
  const [month, setMonth] = useState(panels[0].series[0].pts.length-1);
  const titles = ['单次输入 Token','单次输出 Token','推理占输出的比例','调用工具的请求比例'];
  return <>
    <div className="or-months">
      <time>{panels[0].series[0].pts[month][0]}</time>
      <Switch items={['输入','输出','推理','工具']} value={active} change={setActive}/>
      <span>移动指针或按方向键，同步比较四项指标</span>
    </div>
    <div className="or-multiples">{panels.map((panel,m) => {
      const [human,agent] = panel.series;
      const ratio = m>=2;
      return <div key={panel.title} className={m===active ? 'or-current' : undefined}>
        <strong>{titles[m]}</strong>
        <Plot label={titles[m]} dates={agent.pts.map(p=>p[0])} selected={month} select={setMonth}
          rows={[[ 'Agent',purple,agent.pts.map(p=>p[1])],['人类',blue,human.pts.map(p=>p[1])]]}
          max={[100000,1200,1,1][m]} tick={v=>ratio?num(v*100)+'%':!m && v?v/10000+'万':num(v)} format={ratio?pct:num}/>
      </div>;
    })}</div>
  </>;
}

export function Lines({kind}) {
  const [m,set] = useState(0);
  const price = kind==='V.1', cache=kind==='III.5';
  const series = price?f[kind].views[m].series:f[kind].series;
  const names = price ? (m ? [['开放权重',mint],['闭源',pink]] : [['均价',pink]]) : cache ? keys :
    [['按用量加权',mint],['模型平均',blue],['P90',purple]];
  return <>
    {price && <div className="or-tools"><strong>美元 / 百万付费 Token</strong><Switch items={['整体','分组']} value={m} change={set}/></div>}
    <Plot key={m} dates={series[0].pts.map(p=>p[0])} rows={names.map(([name,c],j)=>[name,c,series[j].pts.map(p=>p[1]),series[j].dash])}
      label={price?'每周混合均价':cache?'每周缓存占比':'每月供应商数量'} max={price?(m?1.6:1):cache?1:44}
      format={price?v=>'$'+v.toFixed(3):cache?pct:v=>v.toFixed(1)}
      tick={cache?n=>num(n*100)+'%':n=>+n.toFixed(2)}/>
  </>;
}

export function Ages() {
  const {x,series} = f['IV.10'];
  const labels = ['不足 1 个月','1–3 个月','3–6 个月','6–12 个月','超过 1 年'];
  const colors = [purple,blue,mint,'#ffbf77',pink];
  return <Plot label="不同模型年龄的月度用量份额" dates={x} bars
    rows={series.map((s,j)=>[labels[j],colors[j],s.pts.map(p=>p[1])])}
    max={1} tick={v=>num(v*100)+'%'} format={pct}/>;
}

export function Shares() {
  const [m,setMode] = useState(0);
  const views = f['IV.1'].views;
  const dates = views[0].series[0].pts.map(p=>p[0]);
  const [i,set] = useState(dates.length-1);
  return <>
    <div className="or-tools"><strong>开放权重与闭源模型</strong>
      <Switch items={['Token 用量','支出金额']} value={m} change={setMode}/></div>
    <Plot label="各周模型份额" dates={dates} selected={i} select={set} stack
      rows={views[m].series.map((s,j)=>[j?'闭源':'开放权重',j?pink:mint,s.pts.map(p=>p[1])])}
      max={1} tick={v=>num(v*100)+'%'} format={pct}/>
  </>;
}
