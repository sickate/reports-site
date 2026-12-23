import { fmt } from './chartKit.jsx'
import { SIM_NEAR_FULL, SIM_REAL_GAP } from './insights.js'

const simReal = (sim, real) => {
  const full = sim >= SIM_NEAR_FULL
  const far = sim - real >= SIM_REAL_GAP
  if (full && far) return '仿真基准已接近满分，真机仍差得远。'
  if (full) return '仿真基准已接近满分。'
  if (far) return `真机比仿真低 ${fmt(sim - real, 0)} 个百分点。`
  return ''
}

/** 综合 / 科研 / 机器人：三张小卡，数字来自 insights.domains。 */
export default function Domains({ insights }) {
  const { general, science, robotics } = insights.domains
  const cards = [
    general && {
      key: 'general',
      title: '综合',
      value: `${fmt(general.score)} ECI`,
      text:
        general.gain != null
          ? `美国前沿 ${general.model}，一年${general.gain > 0 ? `提高 ${fmt(general.gain)} 点` : '没有刷新纪录'}。`
          : `美国前沿 ${general.model}。`,
    },
    (science.erdos || science.physics) && {
      key: 'science',
      title: '科研',
      value: science.erdos ? `${fmt(science.erdos.score, 0)}${science.erdosTotal ? ` / ${science.erdosTotal}` : ''} 题` : `${fmt(science.physics.score)}%`,
      text: [
        science.erdos && `Erdős 开放问题标准预算下最多解出 ${fmt(science.erdos.score, 0)} 题（${science.erdos.model}）`,
        science.erdosAny && science.erdos && science.erdosAny.score > science.erdos.score && `高预算可达 ${fmt(science.erdosAny.score, 0)} 题`,
        science.physics && `FrontierPhysics 审计榜最高 ${fmt(science.physics.score)}%（${science.physics.model}）`,
      ]
        .filter(Boolean)
        .join('；') +
        (science.erdos && science.erdosTotal && science.erdos.score < science.erdosTotal / 2 ? '。开放研究问题解出不到一半，远未饱和。' : '。'),
    },
    (robotics.sim || robotics.real) && {
      key: 'robotics',
      title: '机器人',
      value: robotics.sim && robotics.real ? `${fmt(robotics.sim.score, 0)}% vs ${fmt(robotics.real.score, 0)}%` : '—',
      text:
        robotics.sim && robotics.real
          ? `仿真里的 LIBERO 原版四套任务成功率已达 ${fmt(robotics.sim.score)}%（${robotics.sim.model}），真机 Table30 V2 最高只有 ${fmt(robotics.real.score)}%（${robotics.real.model}，部分任务覆盖）。${simReal(robotics.sim.score, robotics.real.score)}`
          : '仿真或真机数据暂缺。',
    },
  ].filter(Boolean)
  return (
    <section className="insight-domains" aria-label="分领域">
      {cards.map((c) => (
        <article key={c.key} className="insight-card" data-domain={c.key}>
          <small>{c.title}</small>
          <div className="insight-value"><strong>{c.value}</strong></div>
          <p>{c.text}</p>
        </article>
      ))}
    </section>
  )
}
