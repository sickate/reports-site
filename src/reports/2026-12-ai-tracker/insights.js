// Pure, data-driven findings for the tracker's insight sections. Every function takes `asOf`
// (ISO date) and ignores rows released after it, so a chart can be replayed frame by frame.
export const DAY = 86400000
export const MONTH_DAYS = 30.4375
const t = (iso) => Date.parse(iso.slice(0, 10))
const valid = (r) => Number.isFinite(r?.score)
export const months = (days) => days / MONTH_DAYS
export const round1 = (n) => Math.round(n * 10) / 10
export const isUS = (r) => (r.country || '').includes('United States')
export const isChina = (r) => (r.country || '').includes('China')
// Robotics and leaderboard rows often lack a model release date; fall back to the first date we have.
export const anyDate = (r) => r.release || r.published || r.evaluated || r.submitted || null

const median = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Running maximum by release date: one step per new record. */
export function frontier(rows, asOf, dateOf = (r) => r.release) {
  const steps = []
  rows
    .filter((r) => valid(r) && dateOf(r) && dateOf(r).slice(0, 10) <= asOf)
    .map((r) => ({ row: r, date: dateOf(r).slice(0, 10) }))
    .sort((a, b) => a.date.localeCompare(b.date) || b.row.score - a.row.score)
    .forEach(({ row, date }) => {
      if (!steps.length || row.score > steps.at(-1).score)
        steps.push({ date, score: row.score, model: row.model, vendor: row.vendor, row })
    })
  return steps
}

/** Value of a step series on a given date (last step on or before it). */
export const valueAt = (steps, iso) => steps.filter((s) => s.date <= iso).at(-1) || null

export function usChinaGap(eciRows, asOf) {
  const us = frontier(eciRows.filter(isUS), asOf)
  const cn = frontier(eciRows.filter(isChina), asOf)
  const points = cn.map((p) => {
    const hit = us.find((u) => u.score >= p.score)
    const lagDays = hit ? Math.round((t(p.date) - t(hit.date)) / DAY) : null
    return { ...p, usDate: hit?.date ?? null, usModel: hit?.model ?? null, lagDays }
  })
  const recent = points.filter((p) => p.lagDays != null).slice(-5)
  const latest = points.at(-1) || null
  const usNow = us.at(-1) || null
  return {
    us,
    cn,
    points,
    summary:
      latest && usNow
        ? {
            model: latest.model,
            vendor: latest.vendor,
            score: latest.score,
            date: latest.date,
            usDate: latest.usDate,
            usModel: latest.usModel,
            latestLagMonths: latest.lagDays == null ? null : round1(months(latest.lagDays)),
            medianLagMonths: recent.length ? round1(months(median(recent.map((p) => p.lagDays)))) : null,
            lagSample: recent.length,
            usModelNow: usNow.model,
            usScore: usNow.score,
            gap: usNow.score - latest.score,
          }
        : null,
  }
}

export function frontierGain(eciRows, asOf, days = 365) {
  const us = frontier(eciRows.filter(isUS), asOf)
  const now = us.at(-1)
  const then = new Date(t(asOf) - days * DAY).toISOString().slice(0, 10)
  const before = valueAt(us, then)
  if (!now) return null
  return { now, before, since: then, days, gain: before ? now.score - before.score : null }
}

function fitDoubling(steps) {
  const xs = steps.map((s) => t(s.date) / DAY)
  const ys = steps.map((s) => Math.log2(s.score))
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = ys.reduce((a, b) => a + b, 0) / ys.length
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0)
  if (!sxx) return null
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx // log2(minutes) per day
  if (!(slope > 0)) return null
  return { slope, intercept: my - slope * mx, doublingMonths: round1(months(1 / slope)) }
}

export const TH2 = 'Time Horizon 2 (pooled, 50% success)'
export const V11 = 'Time Horizon v1.1 (50% success)'

export function horizon(metrRows, asOf) {
  const th2 = frontier(metrRows.filter((r) => r.protocol === TH2 && r.score > 0), asOf)
  const v11 = frontier(metrRows.filter((r) => r.protocol === V11 && r.score > 0), asOf)
  let fitted = th2
  let protocol = TH2
  let windowStart = th2[0]?.date ?? null
  let fallback = false
  if (th2.length < 4) {
    fallback = true
    protocol = V11
    windowStart = '2024-01-01'
    fitted = v11.filter((s) => s.date >= windowStart)
  }
  const fit = fitted.length >= 2 ? fitDoubling(fitted) : null
  const last = fitted.at(-1) || null
  const hours = (m) => (m == null ? null : m / 60)
  return {
    protocol,
    fallback,
    note: fallback
      ? `Time Horizon 2 前沿点不足 4 个，改用 v1.1 50% 自 ${windowStart} 起的前沿点拟合`
      : `Time Horizon 2 50% 前沿点（${fitted.length} 个，${windowStart} 起）拟合`,
    basis: fallback
      ? `v1.1 50% 前沿 ${fitted.length} 个点（${windowStart} 起；TH2 不足 4 个点）`
      : `TH2 前沿 ${fitted.length} 个点（${windowStart} 起）`,
    windowStart,
    points: fitted.length,
    th2,
    v11,
    fit,
    doublingMonths: fit?.doublingMonths ?? null,
    latest: last && {
      model: last.model,
      date: last.date,
      hours: hours(last.score),
      low: hours(last.row.confidence_low),
      high: hours(last.row.confidence_high),
    },
  }
}

export const PASS_SCORE = 50

/**
 * Rungs sorted by difficulty (EDI). A rung is `passed` only when the US frontier ECI is at or
 * above its EDI *and* some model has actually scored ≥ 50% on it by `asOf`; ECI above EDI
 * without that observation is `predicted` (the fit says it should be passed, the data does not).
 */
export function ladder(benchMeta, eciFrontierNow, benchRows = [], asOf = '9999-12-31') {
  const frontierNow = Number.isFinite(eciFrontierNow) ? eciFrontierNow : null
  const rungs = benchMeta
    .filter((b) => Number.isFinite(b.edi))
    .sort((a, b) => a.edi - b.edi)
    .map((b) => {
      const best = frontier(benchRows.filter((r) => r.protocol === b.protocol), asOf).at(-1)?.score ?? null
      const above = frontierNow != null && b.edi <= frontierNow
      const state = !above ? 'ahead' : best != null && best >= PASS_SCORE ? 'passed' : 'predicted'
      return { protocol: b.protocol, edi: b.edi, chain: b.chain, status: b.status, best, state }
    })
  const passed = rungs.filter((b) => b.state === 'passed')
  return {
    rungs,
    frontier: frontierNow,
    passed: passed.at(-1) || null,
    passedCount: passed.length,
    predicted: rungs.filter((b) => b.state === 'predicted'),
    next: frontierNow == null ? null : rungs.find((b) => b.state === 'ahead') || null,
    uncalibrated: benchMeta.filter((b) => !Number.isFinite(b.edi)).map((b) => b.protocol),
  }
}

const THRESHOLDS = [50, 80, 90]

export function relay(benchRows, benchMeta, asOf) {
  const chains = {}
  for (const meta of [...benchMeta].sort((a, b) => a.chain.localeCompare(b.chain) || a.chain_order - b.chain_order)) {
    const steps = frontier(
      benchRows.filter((r) => r.protocol === meta.protocol),
      asOf,
    )
    const cross = Object.fromEntries(THRESHOLDS.map((k) => [k, steps.find((s) => s.score >= k)?.date ?? null]))
    const ceiling = Number.isFinite(meta.score_ceiling) ? meta.score_ceiling : null
    const best = steps.at(-1) || null
    ;(chains[meta.chain] ||= []).push({
      protocol: meta.protocol,
      order: meta.chain_order,
      status: meta.status,
      ceiling,
      // 90% sits within 10 points of what the benchmark can award (label noise, broken items).
      nearCeiling: ceiling != null && ceiling - 90 <= 10,
      ceilingBelow90: ceiling != null && ceiling < 90,
      benchmarkRelease: meta.benchmark_release,
      steps,
      best,
      cross,
      months50to90: cross[50] && cross[90] ? round1(months((t(cross[90]) - t(cross[50])) / DAY)) : null,
    })
  }
  return chains
}

const best = (rows, asOf, test = () => true) =>
  rows
    .filter((r) => valid(r) && test(r) && anyDate(r) && anyDate(r).slice(0, 10) <= asOf)
    .reduce((a, r) => (!a || r.score > a.score ? r : a), null)

export const ERDOS_STANDARD = /\$300 and 72 h/
export const PHYSICS_MAIN = /BenchFlow audited/
export const LIBERO_SIM = 'LIBERO original · 4-suite success rate'
export const TABLE30_REAL = 'Table30 V2 · partial coverage · success rate'

/** Problem count stated in a protocol string, e.g. "68 problems" → 68. */
export const problemCount = (protocol) => {
  const m = /(\d+)\s*problems/i.exec(protocol || '')
  return m ? Number(m[1]) : null
}
export const SIM_NEAR_FULL = 95 // % success at which a sim benchmark counts as near-saturated
export const SIM_REAL_GAP = 30 // points between sim and real worth calling out

export function domains(sources, asOf) {
  const gain = frontierGain(sources.eci?.rows || [], asOf)
  const erdos = best(sources.erdos?.rows || [], asOf, (r) => ERDOS_STANDARD.test(r.protocol))
  return {
    general: gain && { score: gain.now.score, model: gain.now.model, gain: gain.gain, since: gain.since },
    science: {
      erdos,
      erdosTotal: problemCount(erdos?.protocol),
      erdosAny: best(sources.erdos?.rows || [], asOf),
      physics: best(sources.physics?.rows || [], asOf, (r) => PHYSICS_MAIN.test(r.protocol)),
    },
    robotics: {
      sim: best(sources.libero?.rows || [], asOf, (r) => r.protocol === LIBERO_SIM),
      real: best(sources.table30?.rows || [], asOf, (r) => r.protocol === TABLE30_REAL),
    },
  }
}

/** Everything the page needs, computed once per asOf. */
export function insights(data, asOf) {
  const s = data.sources
  const gap = usChinaGap(s.eci.rows, asOf)
  const gain = frontierGain(s.eci.rows, asOf)
  const meta = s.bench?.benchmarks || []
  return {
    asOf,
    benchMeta: meta,
    gap,
    gain,
    horizon: horizon(s.metr.rows, asOf),
    ladder: ladder(meta, gain?.now.score ?? null, s.bench?.rows || [], asOf),
    relay: relay(s.bench?.rows || [], meta, asOf),
    domains: domains(s, asOf),
  }
}

export const ym = (iso) => (iso ? `${iso.slice(0, 4)} 年 ${Number(iso.slice(5, 7))} 月` : '—')
