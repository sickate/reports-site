export default function Research() {
  return <section className="cma-section cma-research" aria-labelledby="cma-research-title">
    <div className="cma-section-head">
      <div><h2 id="cma-research-title">三家公司把多少算力用于研发？</h2>
        <p>独立研究情景 · 不随地图筛选，不计入项目合计</p>
      </div>
    </div>
    <p>按「2030FY」转引图的年末口径，Alphabet、Meta 和 Anthropic 用于训练、研发及内部使用的功率合计，2026 年约 12.6 GW，2027 年约 29.1 GW，2028 年约 50 GW。其中 2026 年约占三家总量的一半。用途估算可能覆盖地图中的同一批设施。</p>
    <p>2028 年，Meta 约 17.1 GW，占自身总量约 76%，比 Alphabet 的 14.2 GW 高约 20%。Alphabet 的 14.2 GW 约占其全公司 31.6 GW 的 45%。图中没有拆出云业务或核心产品各自的训练份额。</p>
    <details>
      <summary>核对推理收入单位与估算边界</summary>
      <p>另一张图的分母是年内平均推理功率。2028 年 Alphabet 核心业务、Meta、Anthropic 分别约为每瓦 319、90、81 美元。每吉瓦相当于十亿瓦，不能把原数字直接写成美元/GW，也不能用年末容量倒推全年收入。</p>
      <p>两图仅核到二次转引，原始研报、发布日期和模型假设未核实。ANT 按随图摘要解释为 Anthropic。图中分项与总数有约 0.1 GW 舍入差异。核心业务收入、平均推理容量及资本开支预测不用于项目估值或融资认定。</p>
    </details>
    <p className="cma-section-note">项目按披露窗口累计，假设既有阶段持续运行。投运只说明设施已交付或运营，无法据此判断空闲可租容量、芯片利用率或实际计算吞吐量。资金按披露范围展示，同一笔融资可能支持多个阶段。</p>
  </section>;
}
