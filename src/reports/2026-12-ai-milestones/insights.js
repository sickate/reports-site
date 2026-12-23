// Pure insight functions for the milestones page. Every headline number on the page is
// computed here from the page's own data; every function takes `asOf` and ignores anything
// published or traded after it, so the page can be replayed for video frames (?asOf=).

const DAY = 86400000;
const t = (date) => Date.parse(`${date}T00:00:00Z`);
const days = (a, b) => Math.round((t(b) - t(a)) / DAY);
const shift = (date, delta) => new Date(t(date) + delta * DAY).toISOString().slice(0, 10);

export const ARR_COMPANIES = ['OpenAI', 'Anthropic'];
// A disclosure spanning more than about a month (e.g. a full-year figure) is not a reading at
// one date; the race only compares point-in-time readings.
export const POINT_MAX_DAYS = 45;
export const isPointInTime = (item) => days(item.periodStart, item.periodEnd) <= POINT_MAX_DAYS;

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * ARR race between the two labs, using point-in-time disclosures published on or before asOf.
 * Each reading is placed at its observation date (periodEnd). At any date a company's
 * "latest disclosed value" is its reading with the latest observation date on or before it.
 */
export function arrRace(arr, asOf) {
  const readings = arr
    .filter((item) => ARR_COMPANIES.includes(item.company) && item.date <= asOf && isPointInTime(item))
    .map((item) => ({ ...item, obs: item.periodEnd }))
    .filter((item) => item.obs <= asOf)
    // Same observation date: the later publication wins.
    .sort((a, b) => a.obs.localeCompare(b.obs) || a.date.localeCompare(b.date));
  const byCompany = Object.fromEntries(ARR_COMPANIES.map((c) => [c, readings.filter((r) => r.company === c)]));
  const latestAt = (company, date) => byCompany[company].filter((r) => r.obs <= date).at(-1) || null;

  let crossover = null;
  for (const date of [...new Set(readings.map((r) => r.obs))]) {
    const a = latestAt('Anthropic', date);
    const o = latestAt('OpenAI', date);
    if (a && o && a.value > o.value) {
      crossover = { date, anthropic: a, openai: o };
      break;
    }
  }

  const latest = Object.fromEntries(ARR_COMPANIES.map((c) => [c, byCompany[c].at(-1) || null]));
  const target = shift(asOf, -365);
  const growth = Object.fromEntries(
    ARR_COMPANIES.map((company) => {
      const end = latest[company];
      if (!end) return [company, null];
      const candidates = byCompany[company].filter((r) => r.obs < end.obs && Math.abs(days(r.obs, target)) <= 120);
      // Nearest to asOf-365; on a tie keep the earlier reading (the longer, more conservative span).
      const start = candidates.reduce(
        (best, r) => (!best || Math.abs(days(r.obs, target)) < Math.abs(days(best.obs, target)) ? r : best),
        null,
      );
      if (!start) return [company, null];
      return [company, { start, end, multiple: end.value / start.value, months: days(start.obs, end.obs) / 30.44 }];
    }),
  );

  const used = [latest.OpenAI, latest.Anthropic, crossover?.anthropic, crossover?.openai].filter(Boolean);
  const leader =
    latest.OpenAI && latest.Anthropic ? (latest.Anthropic.value > latest.OpenAI.value ? 'Anthropic' : 'OpenAI') : null;
  return {
    asOf,
    readings,
    latest,
    leader,
    crossover,
    growth,
    growthTarget: target,
    caveats: {
      mixedKinds: new Set(used.map((r) => r.kind)).size > 1,
      kinds: Object.fromEntries(ARR_COMPANIES.map((c) => [c, latest[c]?.kind || null])),
      qualified: used.filter((r) => r.qualifier && r.qualifier.trim()),
    },
  };
}

export const CHAIN_GROUPS = {
  SOX: '指数/ETF',
  SMH: '指数/ETF',
  NVDA: '算力芯片',
  MU: '存储',
  SNDK: '存储',
  ASML: '设备',
  LITE: '光通信',
  IGV: '软件',
  BUG: '网络安全',
};

const closeRows = (series) => (series?.data || []).map((row) => ({ date: row[0], close: Number(row.at(-1)) }));

/** Cumulative multiple per symbol from `base` (or from listing, flagged) to the last close on or before asOf. */
export function chainReturns(returns, asOf, base = '2022-11-30') {
  return Object.entries(returns)
    .map(([symbol, series]) => {
      const rows = closeRows(series).filter((r) => r.date <= asOf && r.date >= base);
      if (rows.length < 2) return null;
      const start = rows[0];
      const end = rows.at(-1);
      return {
        symbol,
        group: CHAIN_GROUPS[symbol] || '其他',
        start,
        end,
        multiple: end.close / start.close,
        sinceListing: start.date > base,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.multiple - a.multiple);
}

/**
 * Market move around each event: from the close of the last trading day before the event date
 * to the close of the `window`-th trading day counted from the event date (the event date is
 * day 1 when it is a trading day). Events without a prior close or without `window` sessions
 * on or before asOf are reported but not scored.
 */
export function eventMoves(events, returns, asOf, symbol = 'SOX', window = 5, threshold = 0.05) {
  const rows = closeRows(returns[symbol]).filter((r) => r.date <= asOf);
  const moves = [];
  const pending = [];
  const noBase = [];
  for (const event of events.filter((e) => e.date <= asOf)) {
    const after = rows.findIndex((r) => r.date >= event.date);
    const baseIndex = (after < 0 ? rows.length : after) - 1;
    if (baseIndex < 0) {
      noBase.push(event);
      continue;
    }
    const endIndex = (after < 0 ? rows.length : after) + window - 1;
    if (after < 0 || endIndex >= rows.length) {
      pending.push(event);
      continue;
    }
    const base = rows[baseIndex];
    const end = rows[endIndex];
    moves.push({ event, base, end, move: end.close / base.close - 1 });
  }
  const summarize = (list) =>
    list.length
      ? {
          n: list.length,
          median: median(list.map((m) => m.move)),
          medianAbs: median(list.map((m) => Math.abs(m.move))),
          shareAbove: list.filter((m) => Math.abs(m.move) > threshold).length / list.length,
          top: [...list].sort((a, b) => Math.abs(b.move) - Math.abs(a.move)).slice(0, 3),
        }
      : null;
  // Baseline: every window of the same length (close i -> close i+window) up to asOf.
  const baseMoves = [];
  for (let i = 0; i + window < rows.length; i++) baseMoves.push({ move: rows[i + window].close / rows[i].close - 1 });
  const baseline = summarize(baseMoves);
  return {
    asOf,
    symbol,
    window,
    threshold,
    moves,
    pending,
    noBase,
    capability: summarize(moves.filter((m) => !m.event.policy)),
    policy: summarize(moves.filter((m) => m.event.policy)),
    baseline: baseline && { ...baseline, top: undefined },
  };
}

// Curated leader -> follower pairs. The event archive is not exhaustive, so "first event per
// type" comparisons are misleading; only explicitly paired capabilities are measured.
export const FOLLOW_PAIRS = [
  { label: '推理模型', leader: 'openai-o1-test-time-reasoning', follower: 'deepseek-r1-reasoning-weights' },
];

export function followLag(us, cn, pairs = FOLLOW_PAIRS, asOf = '9999-12-31') {
  const all = [...us, ...cn];
  return pairs
    .map((pair) => {
      const leader = all.find((e) => e.id === pair.leader);
      const follower = all.find((e) => e.id === pair.follower);
      if (!leader || !follower || follower.date > asOf) return null;
      return { label: pair.label, leader, follower, days: days(leader.date, follower.date) };
    })
    .filter(Boolean);
}

export const POLICY_KINDS = {
  export_control: '出口管制',
  chip_sales: '芯片销售',
  access_restriction: '访问限制',
  distillation: '蒸馏限制',
  china_policy: '中国政策',
  other: '其他',
};
export const POLICY_REGIONS = { US: '美国', CN: '中国', lab: '实验室' };

/** Policy items shaped like events so the axis, impact chart and list can share them. */
export function policyEvents(policy) {
  return policy.map((p) => ({
    ...p,
    policy: true,
    lane: 'POLICY',
    company: p.actor,
    type: POLICY_KINDS[p.kind] || p.kind,
    change: p.summary,
    evidence: p.effect,
    status: POLICY_REGIONS[p.region] || p.region,
  }));
}

export function insights({ us, cn, arr, returns, policy = [] }, asOf) {
  const capability = [...us, ...cn].filter((e) => e.date <= asOf);
  const policyItems = policyEvents(policy).filter((e) => e.date <= asOf);
  return {
    asOf,
    race: arrRace(arr, asOf),
    chain: chainReturns(returns, asOf),
    impact: eventMoves([...capability, ...policyItems], returns, asOf),
    follow: followLag(us, cn, FOLLOW_PAIRS, asOf),
  };
}
