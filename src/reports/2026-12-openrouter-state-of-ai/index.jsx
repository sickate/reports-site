import React from 'react';
import { ArrowUpRight, ArrowUp, GitFork } from 'lucide-react';
import data from './data.json';
import { Ribbon, Growth, Agents, Lengths, Lines, Shares, Ages } from './Visuals';
import { Coding, Waterfall, Providers } from './Markets';
import './report.css';

const chapters = ['用量增长','Agent 崛起','模型选择','价格变化','供应商竞争'];
const source = 'https://openrouter.ai/state-of-ai/2026';

function Chapter({n, title, intro, children}) {
  return <section id={'or-'+n}>
    <div className="or-kicker"><span>0{n}</span>{chapters[n-1]}</div>
    <h2>{title}</h2><p>{intro}</p>{children}
  </section>;
}

function Figure({id,title,note,children}) {
  const fig = data.figures[id];
  return <figure aria-label={title}>
    <div className="or-figurehead"><div><h3>{title}</h3><div lang="en">{fig.title}</div></div><a href={fig.url} target="_blank" rel="noreferrer">{fig.label}<ArrowUpRight size={14}/></a></div>
    {children}<figcaption>{note}</figcaption>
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
    <Chapter n={1} title={<>请求数增至约 7 倍，<wbr/>Token 用量增至近 25 倍</>}
      intro="本期共处理约 2,093 亿次请求、3,134 万亿个 Token。按总量折算，平均每次请求从约 4,221 个 Token 增至 14,971 个。9 月 28 日那一周，平台处理的 Token 就超过了上期全年。">
      <Figure id="II.1" title="Token 量约为上期的 25 倍，支出约为 9 倍" note="支出倍数取自原图标题，支出不含自带密钥的流量。下图按各期周序对齐用量与请求数。上期为 2024 年 12 月至 2025 年 11 月，本期为 2025 年 12 月至 2026 年 11 月，第二期按官方截点统计，末周从 11 月 23 日开始。含免费与付费用量。">
        <Growth/>
      </Figure>
      <div className="or-tip">沿图表移动、点按或拖动查看数据。用 Tab 聚焦图表后，可按 ← → 逐期查看。</div>
    </Chapter>
    <Chapter n={2} title="2 月，Agent 用量首次超过人类"
      intro="2 月 2 日当周，Agent 类密钥用掉 3.74 万亿个 Token，归为人类的密钥用掉 3.51 万亿。到 11 月 23 日当周，前者已是后者的 8.3 倍。">
      <Figure id="III.1" title="2 月 2 日当周，Agent 的 Token 用量超过人类" note="2025.12.01 至 2026.11.23，按周汇总三类 API 密钥的 Token。占比以当周三类合计为分母，1T 为一万亿。">
        <Agents/>
      </Figure>
      <details><summary>OpenRouter 如何识别 Agent？</summary><p>平台按月综合工具调用率、请求间隔、对话轮数等七项信号。得分 ≥ 0.5 归为 Agent，低于 0.25 归为人类，中间归为混合。分类描述密钥的使用行为，背后可能仍有人在监督。<a href={source+'#fig-III.2'}>原图 III.2 ↗</a></p></details>
      <div className="or-pair">
        <Figure id="III.4" title="Agent 单次请求长度约为人类的 24 倍" note="原题比较 2026 年 10 月的单次总长度，约 86,210 对 3,534 个 Token。2026 年 11 月，Agent 平均带入 89,360 个输入 Token，输出只有 887 个。">
          <Lengths/>
        </Figure>
        <Figure id="III.5" title="Agent 超过九成的输入来自缓存" note="每类密钥从缓存读取的 Token 占该类全部输入的比例。11 月 23 日当周，Agent 为 93.4%，人类为 28.3%。">
          <Lines kind="III.5"/>
        </Figure>
      </div>
    </Chapter>
    <Chapter n={3} title="开放权重拿走近八成用量，支出不到三成"
      intro="11 月 23 日当周，每 100 个 Token 里约有 78 个由开放权重模型处理。换成每 100 美元的账单，这些模型只占约 29 美元。切换用量和支出，可以看到开放权重在两种口径下的走势。">
      <Figure id="IV.1" title="开放权重模型的用量与支出份额" note="2024.11.04 至 2026.11.23。两行分别以平台 Token 总量和支出总额为分母，均排除身份未公开的模型。">
        <Shares/>
      </Figure>
      <Figure id="IV.6" title="每周排名第一的编程模型" note="2025.12.01 至 2026.11.23。按主题分类器识别编程请求，每周只展示榜首及其在当周编程用量或支出中的占比。用量榜有 14 款模型登顶，支出榜有 44 周由 Claude 系列领先。">
        <Coding/>
      </Figure>
      <p className="or-follow">榜首易主只是更替的一面。从全部模型看，发布不足三个月的模型在 2025 年 11 月承接了 52.3% 的 Token。一年后，这一比例升至 84.5%，其中超过一半的总用量落在发布一至三个月的模型上。</p>
      <Figure id="IV.10" title="Token 用量快速流向新模型" note="2025 年 11 月至 2026 年 11 月，按模型年龄分组。每根柱代表当月全部 Token，各色区段表示该年龄组所占份额。">
        <Ages/>
      </Figure>
    </Chapter>
    <Chapter n={4} title="每百万付费 Token，从 88 美分降到 14 美分"
      intro="从 1 月 5 日到 11 月 23 日当周，付费 Token 量增至约 52 倍，支出增至约 8.4 倍。用支出除以付费用量，混合均价下降了约 84%。这笔账还要看用户选了哪些模型、读了多少缓存。">
      <div className="or-pair">
        <Figure id="V.1" title="每百万 Token 的混合均价下降 84%" note="2026.01.05 至 11.23，按周统计。整体或各组支出除以对应付费 Token 量，再乘一百万。仅计 Completions API，排除免费模型、自带密钥、转售、内部与封禁账户，以及身份未公开的模型。">
          <Lines kind="V.1"/>
        </Figure>
        <Figure id="V.2" title="哪些因素拉低了 Token 价格？" note="另取 1 月 5 日至 11 月 9 日当周有标价的文本模型，覆盖约 99% 的 Token。按 Shapley 方法分解，贡献相对期初价格表示。同模型、同供应商的标价从首次有记录时算起。">
          <Waterfall/>
        </Figure>
      </div>
    </Chapter>
    <Chapter n={5} title="热门模型吸引了更多供应商"
      intro="2026 年 11 月，一个有流量的开放权重模型平均由 4.4 家供应商提供。按 Token 用量加权，平均数升至 38.2 家。大量请求集中在供应商选择尤其多的少数模型上。">
      <Figure id="VI.1" title="承接开放权重流量的供应商越来越多" note="2024 年 11 月至 2026 年 11 月，按月统计实际承接流量的供应商。模型平均给每款模型相同权重，P90 表示第 90 百分位。">
        <Lines kind="VI.1"/>
      </Figure>
      <Figure id="VI.2" title="DeepSeek V4.1 Flash 1017 的 50 家供应商，价差近 17 倍" note="2026.10.31 至 11.30，DeepSeek V4.1 Flash 1017 的 50 家供应商。每百万 Token 的实际价格从 0.0064 到 0.1066 美元，按用量加权约 0.0188 美元。请求组合和缓存命中情况也会影响实付价格。">
        <Providers/>
      </Figure>
    </Chapter>
    <footer><h3>数据与方法</h3>
      <p>根据 Peter Walker 为 OpenRouter 撰写的《State of AI 2026》整理。数据仅反映经 OpenRouter 路由的请求，不能直接推算全球市场份额。年度比较沿用原报告的两个观察期，第二期截至 2026 年 11 月 30 日，未覆盖完整自然年。图表使用本地官方数据快照，显示数值经四舍五入。</p>
      <div><a href={source}>原始报告 ↗</a><a href="https://openrouter.ai/state-of-ai-2026.json">官方 JSON ↗</a><a href="#or-top">回到顶部 <ArrowUp size={15}/></a></div>
    </footer>
  </article>;
}
