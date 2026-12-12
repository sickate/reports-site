import React from 'react';
import { ArrowUpRight, ArrowUp, GitFork } from 'lucide-react';
import data from './data.json';
import { Ribbon, Growth, Agents, Lengths, Lines, Shares, Ages } from './Visuals';
import { Coding, Waterfall, Providers } from './Markets';
import FigureIndex from './FigureIndex';
import './report.css';

const chapters = ['用量增长','Agent 崛起','模型选择','价格变化','供应商竞争'];
const source = 'https://openrouter.ai/state-of-ai/2026';

function Chapter({n, title, intro, children}) {
  return <section id={'or-'+n}>
    <div className="or-kicker"><span>0{n}</span>{chapters[n-1]}</div>
    <h2>{title}</h2><p>{intro}</p>{children}
  </section>;
}

function Figure({id,title,caption,insight,children}) {
  const fig = data.figures[id];
  return <figure id={'fig-'+id} aria-label={title}>
    <div className="or-figurehead"><div><h3>{title}</h3><div lang="en">{fig.title}</div></div><a href={fig.url} target="_blank" rel="noreferrer">{fig.label}<ArrowUpRight size={14}/></a></div>
    {children}<figcaption><div><b>图注</b>{caption}</div><div><b>解读</b>{insight}</div></figcaption>
  </figure>;
}

export default function OpenRouterReport() {
  return <article className="or-story" id="or-top">
    <header>
      <Ribbon/>
      <div className="or-cover">
        <div className="or-brand"><GitFork size={22} strokeWidth={2.3}/>OpenRouter <span/> STATE OF AI</div>
        <h1><span>2026</span> 年度 AI 使用报告</h1>
        <p>一年间，OpenRouter 处理的 Token 总量增至上期的 24.6 倍。<br/>哪些请求消耗最多？为什么用量和账单相差这么大？</p>
        <div className="or-meta">2025.12 — 2026.11 <span/> 平台样本 · 数据截至 2026.11.30</div>
      </div>
    </header>
    <nav aria-label="报告章节">{chapters.map((c,i)=><a key={c} href={'#or-'+(i+1)}><span>0{i+1}</span>{c}</a>)}</nav>
    <FigureIndex/>
    <Chapter n={1} title={<>请求数增至约 7 倍，<wbr/>Token 用量增至近 25 倍</>}
      intro="本期共处理约 2,093 亿次请求、3,134 万亿个 Token。按总量折算，平均每次请求从约 4,221 个 Token 增至 14,971 个。9 月 28 日那一周，平台处理的 Token 就超过了上期全年。">
      <Figure id="II.1" title="Token 量约为上期的 25 倍，支出约为 9 倍" caption="上期为 2024 年 12 月至 2025 年 11 月，本期为 2025 年 12 月至 2026 年 11 月。用量含免费和付费流量，用量与请求数各有 52 周。新增模型按首次出现流量计，端点指模型与供应商的组合。两项累计指标上期有 52 个观测值，本期只有 51 个，原图未标日期。" insight="Token 用量增至上期的 24.6 倍，请求数增至 6.9 倍，说明每次请求平均携带更多 Token。支出约为上期的 9 倍，取自原图标题，官方未提供逐周支出序列。">
        <Growth/>
      </Figure>
      <div className="or-tip">沿图表移动、点按或拖动查看数据。用 Tab 聚焦图表后，可按 ← → 逐期查看。</div>
    </Chapter>
    <Chapter n={2} title="2 月，Agent 用量首次超过人类"
      intro="2 月 2 日当周，Agent 类密钥用掉 3.74 万亿个 Token，归为人类的密钥用掉 3.51 万亿。到 11 月 23 日当周，前者已是后者的 8.3 倍。">
      <Figure id="III.1" title="2 月 2 日当周，Agent 的 Token 用量超过人类" caption="按周汇总三类 API 密钥的 Token 用量，可切换总量（万亿 Token）与占比（%），占比以三类用量合计为分母。统计期为 2025.12.01–2026.11.23。" insight="Agent 用量在 2 月 2 日当周首次超过人类，至 11 月 23 日当周达到人类的 8.3 倍。">
        <Agents/>
      </Figure>
      <details><summary>OpenRouter 如何识别 Agent？</summary><p>平台按月综合工具调用率、请求间隔、对话轮数等七项信号。得分 ≥ 0.5 归为 Agent，低于 0.25 归为人类，中间归为混合。分类描述密钥的使用行为，背后可能仍有人在监督。<a href={source+'#fig-III.2'}>原图 III.2 ↗</a></p></details>
      <div className="or-pair">
        <Figure id="III.4" title="Agent 单次请求长度约为人类的 24 倍" caption="2025 年 12 月至 2026 年 11 月，按月比较两类密钥的单次输入与输出长度、推理 Token 占输出的比例，以及调用工具的请求比例。" insight="标题中的 24 倍指 2026 年 10 月的单次输入与输出总长度，Agent 约 86,210 个 Token，人类约 3,534 个。11 月 Agent 平均输入 89,360 个，输出 887 个。">
          <Lengths/>
        </Figure>
        <Figure id="III.5" title="Agent 超过九成的输入来自缓存" caption="各类 API 密钥每周从缓存读取的输入 Token 占比（%），统计期为 2025.12.01–2026.11.23。" insight="11 月 23 日当周，Agent 缓存占比为 93.4%，人类为 28.3%。">
          <Lines kind="III.5"/>
        </Figure>
      </div>
    </Chapter>
    <Chapter n={3} title="开放权重拿走近八成用量，支出不到三成"
      intro="11 月 23 日当周，每 100 个 Token 里约有 78 个由开放权重模型处理。换成每 100 美元的账单，这些模型只占约 29 美元。切换用量和支出，可以看到开放权重在两种口径下的走势。">
      <Figure id="IV.1" title="开放权重模型的用量与支出份额" caption="2024.11.04 至 2026.11.23，排除身份未公开的模型。两个视图分别以当周平台 Token 总量和支出总额为分母。" insight="2026 年 11 月 23 日当周，开放权重模型占用量的 78.1%，占支出的 29.4%。">
        <Shares/>
      </Figure>
      <Figure id="IV.6" title="每周排名第一的编程模型" caption="每周编程 Token 用量或支出的榜首模型及份额（%），请求由主题分类器识别为编程。统计期为 2025.12.01–2026.11.23，共 52 周。" insight="用量榜共有 14 款模型登顶，支出榜 52 周中有 44 周由 Claude 系列领先。">
        <Coding/>
      </Figure>
      <p className="or-follow">榜首易主只是更替的一面。从全部模型看，发布不足三个月的模型在 2025 年 11 月承接了 52.3% 的 Token。一年后，这一比例升至 84.5%，其中超过一半的总用量落在发布一至三个月的模型上。</p>
      <Figure id="IV.10" title="Token 用量快速流向新模型" caption="按模型发布后的年龄分组展示每月 Token 用量份额（%），各月全部 Token 为分母。统计期为 2025.11–2026.11。" insight="发布不足三个月的模型所占份额从 2025 年 11 月的 52.3% 升至 2026 年 11 月的 84.5%。">
        <Ages/>
      </Figure>
    </Chapter>
    <Chapter n={4} title="每百万付费 Token，从 88 美分降到 14 美分"
      intro="从 1 月 5 日到 11 月 23 日当周，付费 Token 量增至约 52 倍，支出增至约 8.4 倍。用支出除以付费用量，混合均价下降了约 84%。这笔账还要看用户选了哪些模型、读了多少缓存。">
      <div className="or-pair">
        <Figure id="V.1" title="每百万 Token 的混合均价下降 84%" caption="每周以付费 Token 支出除以用量，再乘 1,000,000，单位为美元/百万 Token。统计期为 2026.01.05–2026.11.23。仅计 Completions API，排除免费模型、自带密钥、转售、内部与封禁账户，以及身份未公开的模型。" insight="整体混合均价从每百万 Token 约 0.88 美元降至 0.14 美元，降幅约 84%。分组视图对比开放权重与闭源模型。">
          <Lines kind="V.1"/>
        </Figure>
        <Figure id="V.2" title="哪些因素拉低了 Token 价格？" caption="2026.01.05 至 11.09，仅统计有标价的文本模型，覆盖约 99% 的 Token。Shapley 分解对各种因素的作用顺序取平均，再按各自对数变化的贡献分摊总降幅。标价从端点首次记录时算起。" insight="相对期初价格，缓存和转向开放权重分别贡献了 33.35 和 28.34 个百分点的降幅。同一模型、同一供应商的标价变化反而使均价上升了 0.98 个百分点。">
          <Waterfall/>
        </Figure>
      </div>
    </Chapter>
    <Chapter n={5} title="热门模型吸引了更多供应商"
      intro="2026 年 11 月，一个有流量的开放权重模型平均由 4.4 家供应商提供。按 Token 用量加权，平均数升至 38.2 家。大量请求集中在供应商选择尤其多的少数模型上。">
      <Figure id="VI.1" title="承接开放权重流量的供应商越来越多" caption="按月统计每款有流量的开放权重模型对应的供应商数，统计期为 2024.11–2026.11。模型平均对每款模型等权，按用量加权平均以 Token 量加权。紫色虚线为 P90（第 90 百分位）。" insight="2026 年 11 月，模型等权平均为 4.4 家供应商，按 Token 用量加权后为 38.2 家，少数热门模型聚集了更多供应商。">
        <Lines kind="VI.1"/>
      </Figure>
      <Figure id="VI.2" title="DeepSeek V4.1 Flash 1017 的 50 家供应商，价差近 17 倍" caption="展示 DeepSeek V4.1 Flash 各供应商的每百万 Token 实际价格，每个气泡代表一家供应商，气泡越大代表用量越多。统计期为 2026.10.31–2026.11.30，价格单位为美元/百万 Token。" insight="50 家供应商的价格从 0.0064 美元到 0.1066 美元不等，按用量加权约为 0.0188 美元。请求构成与缓存命中也会影响实付价格。">
        <Providers/>
      </Figure>
    </Chapter>
    <footer><h3>数据与方法</h3>
      <p>根据 Peter Walker 为 OpenRouter 撰写的《State of AI 2026》整理。数据仅反映经 OpenRouter 路由的请求，不能直接推算全球市场份额。年度比较沿用原报告的两个观察期，第二期截至 2026 年 11 月 30 日，未覆盖完整自然年。图表使用本地官方数据快照，显示数值经四舍五入。</p>
      <div><a href={source}>原始报告 ↗</a><a href="https://openrouter.ai/state-of-ai-2026.json">官方 JSON ↗</a><a href="#or-top">回到顶部 <ArrowUp size={15}/></a></div>
    </footer>
  </article>;
}
