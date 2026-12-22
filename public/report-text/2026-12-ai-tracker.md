# AI 能力追踪

Report: https://reports.instap.net/reports/2026-12-ai-tracker
Date: 2026-12-22
Coverage: rendered-initial-view-and-existing-data

对比综合能力、科学研究与机器人九项基准的历史实测成绩，查看前沿纪录和原始来源。



INSTAP RESEARCH　 /　 BENCHMARKSAI 能力追踪

01　综合
Artificial Analysis Intelligence IndexEpoch Capabilities IndexMETR Time Horizon
02　科研
FrontierMath ErdősFrontierPhysicsVals RSI Index
03　机器人
BEHAVIOR-1KRoboChallenge Table30 V2LIBERO / Plus
正在读取历史成绩…

数据与口径
每个点代表一次公开成绩。同一协议按所选日期逐日取历史最高值，横线表示纪录保持。变化为截至该源最近成功日与 90 或 180 天前的纪录之差，速度按每 30 日折算，百分比以百分点计。缺少基线显示 —。模型发布时间轴会把后续评测归到模型发布日。
未知日期不参与相应时间轴。不同设置可能影响成绩，请结合明细解读。历史缺口会影响纪录和速度，未观测到新纪录不代表能力停滞。Epoch AI 与 METR 数据按 CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) 整理、筛选与换算。

## Existing authored data: src/reports/2026-12-ai-tracker/stats.js

```
export const day = 86400000
export const protocol = (r) => [r.protocol, r.unit, r.environment].join('|')
export const unique = (values) => [...new Set(values)]
export const number = (n) => n.toLocaleString('zh-CN', { maximumSignificantDigits: 5 })

export function frontier(rows) {
  const best = []
  for (const row of [...rows]
    .filter((r) => r.date)
    .sort((a, b) => a.date.localeCompare(b.date) || b.score - a.score)) {
    if (!best.length || row.score > best.at(-1).score) best.push(row)
  }
  return best
}

export function change(steps, end, days) {
  const before = steps.filter((r) => Date.parse(r.date) <= end - days * day).at(-1)
  const after = steps.filter((r) => Date.parse(r.date) <= end).at(-1)
  if (!before || !after) return null
  const diff = after.score - before.score
  return { diff, speed: (diff * 30) / days }
}

```


## Existing data files

- https://reports.instap.net/data/ai-tracker.json
