import React from 'react';
import data from './data.json';

// Short Chinese navigation labels in the official figure order within each chapter.
const groups = [
  ['II', '年度规模', ['用量与支出的年度增长']],
  ['III', 'Agent 的崛起', [
    'Agent 与人类的每周用量','Agent 密钥的分类方法','Agent 的用量份额与请求份额',
    '单次请求长度与工具调用','不同密钥的输入缓存比例','各实验室向 Agent 转变的时间',
    '11 月各实验室的 Agent 用量占比','各实验室的 Token 用途',
  ]],
  ['IV', '模型选择与更替', [
    '开放权重模型的用量与支出份额','开放权重厂商的用量与支出排名','用量前 13 的开放权重模型家族',
    '前沿闭源模型的竞争','开放权重与闭源模型的用量榜和支出榜','每周排名第一的编程模型',
    'DeepSeek 与 Anthropic 的编程用量和支出','模型能力与实际用量','热门模型的份额半衰期',
    '不同年龄模型的用量份额','各实验室的留存率变化','首发用户与后续用户的留存率',
  ]],
  ['V', '价格与支出', [
    '每百万付费 Token 的混合均价','均价下跌的因素分解','供应商的 Agent 缓存比例',
    '开放权重与闭源模型的量价变化','Agent 输入与输出之比','11 款后继模型的首发标价',
    '各实验室的降价因素','Agent 与人类流量的价格变化','各类任务的单位成本',
    '模型家族内的价格与用量','付费用量、支出和均价的增长倍数',
  ]],
  ['VI', '推理供应商', [
    '每款开放权重模型的供应商数量','DeepSeek V4.1 Flash 1017 的供应商价差',
    '模型流量与供应商数量','供应商领先地位的变化','推理市场中的速度与质量',
  ]],
  ['VII', '组织与企业', [
    'AI 创业公司每月使用的模型数','企业用量与支出的变化','组织关注的使用限制',
    '支出上限的设置与触发','零数据保留要求覆盖的用量',
  ]],
  ['VIII', '统计方法', ['年度用量与请求数对照表','指标定义与统计范围']],
];

export default function FigureIndex() {
  const total = groups.reduce((n, [, , labels]) => n + labels.length, 0);
  const embedded = Object.keys(data.figures).length;
  return <details className="or-index">
    <summary>原报告图表索引 <span>{embedded} 张本页图卡 · {total - embedded} 个原站链接</span></summary>
    {groups.map(([chapter, name, labels]) => <div key={chapter}>
      <h4>{chapter}　{name}</h4>
      <ul>{labels.map((label, i) => {
        const id = chapter + '.' + (i + 1);
        const local = !!data.figures[id];
        const hash = '#fig-' + id;
        return <li key={id}>
          <a href={local ? hash : data.urls.page + hash} target={local ? undefined : '_blank'} rel="noreferrer">
            <span>{id}</span>{label}<b>{local ? '本页 ↓' : '原站 ↗'}</b>
          </a>
        </li>;
      })}</ul>
    </div>)}
  </details>;
}
