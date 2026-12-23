// Headline cards. Pure (no JSX) so the unit test can check the rendered sentences; every
// number comes from insights().

export const fmt = (n, digits = 1) =>
  n == null || !Number.isFinite(n)
    ? '—'
    : n.toLocaleString('zh-CN', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
export const ym = (date) => `${date.slice(0, 4)} 年 ${Number(date.slice(5, 7))} 月`;
export const pct = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v * 100), digits)}%`;
export const times = (m) => `×${fmt(m, 1)}`;
const QUAL = { '>': '超过 ', 约: '约 ', 近: '近 ' };
/** ARR in US$ bn -> 「超过 300 亿美元」 */
export const yi = (r, unit = true) =>
  `${QUAL[r.qualifier?.trim()] || ''}${fmt(r.value * 10, 0)} 亿${unit ? '美元' : ''}`;
const KIND = { official: '公司披露', reported: '媒体报道' };

export function findings(i) {
  const cards = [];
  const { race, chain, impact } = i;
  const a = race.latest.Anthropic;
  const o = race.latest.OpenAI;
  if (a && o) {
    const c = race.crossover;
    const kinds = `Anthropic 最新为${KIND[a.kind]}，OpenAI 为${KIND[o.kind]}`;
    const qual = race.caveats.qualified.length ? '；带「超过」「约」的是下限或约数，交叉只说明按披露口径的先后' : '';
    cards.push({
      key: 'race',
      label: 'ARR 交叉',
      value: c ? c.date.slice(0, 7).replace('-', '.') : `${race.leader} 领先`,
      unit: c ? 'Anthropic 反超' : '',
      delta: `最新 ${fmt(a.value * 10, 0)} 亿 vs ${fmt(o.value * 10, 0)} 亿美元`,
      text: c
        ? `按双方已披露数字，Anthropic 年化收入在 ${ym(c.date)}超过 OpenAI（${yi(c.anthropic, false)} vs ${yi(c.openai)}）；最新${yi(a, false)}（${ym(a.obs)}）vs ${yi(o)}（${ym(o.obs)}）${race.leader === 'OpenAI' ? '，OpenAI 已重新领先' : ''}。`
        : `按双方已披露数字，OpenAI 年化收入仍领先：最新${yi(o, false)}（${ym(o.obs)}）vs Anthropic ${yi(a)}（${ym(a.obs)}）。`,
      caveat: `${kinds}${qual}。`,
      source: `仅比较时点披露（覆盖期 ≤45 天），按观测日对齐；截至 ${i.asOf}`,
    });
  }
  const ga = race.growth.Anthropic;
  const go = race.growth.OpenAI;
  if (ga || go) {
    const part = (name, g) =>
      g
        ? `${name} 从 ${ym(g.start.obs)}的${yi(g.start, false)}增至 ${ym(g.end.obs)}的${yi(g.end)}（${times(g.multiple)}，相隔 ${fmt(g.months, 0)} 个月）`
        : `${name} 缺少一年前的时点披露`;
    const lead = ga && go ? (ga.multiple >= go.multiple ? ['Anthropic', ga] : ['OpenAI', go]) : ga ? ['Anthropic', ga] : ['OpenAI', go];
    const other = lead[0] === 'Anthropic' ? ['OpenAI', go] : ['Anthropic', ga];
    cards.push({
      key: 'growth',
      label: '增速',
      value: times(lead[1].multiple),
      unit: `${lead[0]} · 约一年`,
      delta: other[1] ? `${other[0]} ${times(other[1].multiple)}` : null,
      text: `${part('Anthropic', ga)}；${part('OpenAI', go)}。`,
      source: `起点取最接近 ${race.growthTarget} 的时点披露，终点取最新披露`,
    });
  }
  const full = chain.filter((r) => !r.sinceListing);
  if (full.length >= 3) {
    const [first, second] = full;
    const last = full.at(-1);
    const index = full.find((r) => r.symbol === 'SOX');
    const listed = chain.filter((r) => r.sinceListing);
    const label = (r) => `${r.group} ${r.symbol} ${times(r.multiple)}`;
    cards.push({
      key: 'chain',
      label: '产业链分化',
      value: times(first.multiple),
      unit: `${first.group} ${first.symbol}`,
      delta: `${last.group} ${last.symbol} 仅 ${times(last.multiple)}`,
      text:
        `ChatGPT 发布（${first.start.date}）以来，涨得最多的是${label(first)}、${label(second)}；${last.group} ${last.symbol} 仅 ${times(last.multiple)}` +
        (index ? `，半导体指数 SOX 为 ${times(index.multiple)}` : '') +
        '。' +
        (listed.length
          ? `${listed.map((r) => `${r.symbol} 自 ${r.start.date} 上市以来 ${times(r.multiple)}`).join('、')}，起点不同，未参与排名。`
          : ''),
      source: `收盘价倍数（拆股调整、不含分红），截至 ${full[0].end.date}`,
    });
  }
  const cap = impact.capability;
  const base = impact.baseline;
  if (cap && base) {
    const top = cap.top[0];
    const more = cap.shareAbove - base.shareAbove;
    cards.push({
      key: 'impact',
      label: '发布与行情',
      value: pct(cap.median),
      unit: `SOX ${impact.window} 日中位`,
      delta: `${fmt(cap.shareAbove * 100, 0)}% 的事件 |涨跌| > ${fmt(impact.threshold * 100, 0)}%`,
      text:
        `${cap.n} 次能力发布前后 ${impact.window} 个交易日，SOX 中位涨跌 ${pct(cap.median)}，普通 ${impact.window} 日窗口为 ${pct(base.median)}，方向上看不出规律；` +
        `|涨跌| 超过 ${fmt(impact.threshold * 100, 0)}% 的占 ${fmt(cap.shareAbove * 100, 0)}%（普通窗口 ${fmt(base.shareAbove * 100, 0)}%）${Math.abs(more) < 0.05 ? '，与平常相当' : ''}。` +
        `最大的例外是 ${top.event.title}（${top.event.date}，${pct(top.move)}）。同期不等于因果。`,
      source: `${impact.symbol}：事件日前一交易日收盘 → 第 ${impact.window} 个交易日收盘`,
    });
  }
  return cards;
}
