const upstream = '/reports/2026-04-semiconductor-upstream'
const china = '/reports/2026-11-china-semiconductor'

export const links = {
  upstream: ['2026-04 · 半导体上游研究', upstream],
  china: ['2026-11 · 中国半导体产业研究', china],
  market: ['站内细分市场数据（JSONL）', '/data/semiconductor-upstream-subsegments.jsonl'],
  exposures: ['站内公司环节映射（JSONL）', '/data/semiconductor-upstream-company-exposures.jsonl'],
  finance: ['站内公开财务数据（JSONL）', '/data/company-financials.jsonl'],
  semiEquipment: ['SEMI · 2025 全球设备账单', 'https://www.semi.org/en/SEMI-Reports-Global-Semiconductor-Equipment-Billings-Reached-135-Billion-in-2025'],
  semiForecast: ['SEMI · 2026 年 12 月设备预测', 'https://www.semi.org/en/semi-press-release/global-semiconductor-equipment-sales-projected-to-reach-a-record-of-279-billion-dollars-in-2028-semi-reports'],
  semiMaterials: ['SEMI · 2025 半导体材料收入', 'https://www.semi.org/en/semi-press-release/global-semiconductor-materials-market-revenue-reaches-record-73.2-billion-dollars-in-2025-semi-reports'],
  semiMaterialOutlook: ['SEMI · 2025 年 7 月材料细分统计与预测', 'https://www.semi.org/sites/semi.org/files/2025-09/5%20Clark%20Tseng_Building%20the%20Future-AI%20Investment%2C%20Equipment%20%26%20Materials%20Market%20Outlook.pdf#page=25'],
  semiWaferHistory: ['SEMI · 2020–2024 半导体硅片统计', 'https://www.semi.org/en/semi-press-release/worldwide-silicon-wafer-shipments-and-revenue-start-recovery-in-late-2024-semi-reports'],
  semiWafer: ['SEMI · 2025 半导体硅片年报', 'https://www.semi.org/en/semi-press-release/semi-reports-2025-annual-worldwide-silicon-wafer-shipments-and-revenue-results'],
  semiWaferQuarter: ['SEMI · 硅片季度出货统计', 'https://www.semi.org/en/products-services/market-data/materials/si-shipment-statistics'],
  asml: ['ASML · 2025 年报', 'https://investor.asml.com/annual-reports/2025'],
  asmlQuarter: ['ASML · 2026 第三季度财报', 'https://www.investor.asml.com/news-releases/news-release-details/asml-reports-eu11.7-billion-total-net-sales-and-eu5.0-billion-net-income-q3-2026'],
  lam: ['Lam Research · FY2026 Form 10-K', 'https://www.sec.gov/Archives/edgar/data/707549/000070754926000037/lrcx-20260628.htm'],
  amat: ['Applied Materials · FY2026 Form 10-K', 'https://ir.appliedmaterials.com/static-files/0fc05645-c9dc-4413-91ff-c7c654827cbd'],
  kla: ['KLA · FY2026 Form 10-K', 'https://ir.kla.com/sec-filings/annual-reports/content/0000319201-26-000027/klac-20260630.htm'],
  tsmc: ['台积电 · 2025 年报', 'https://investor.tsmc.com/static/annualReports/2025/english/index.html'],
  piotech: ['拓荆科技 · 2025 年报', 'https://static.cninfo.com.cn/finalpage/2026-04-28/1225222226.PDF'],
  piotechHalf: ['拓荆科技 · 2026 半年报', 'https://static.cninfo.com.cn/finalpage/2026-08-21/1225486631.PDF'],
  dinglong: ['鼎龙股份 · 2026 年光刻胶订单公告', 'https://static.cninfo.com.cn/finalpage/2026-06-12/1225366157.PDF'],
}

const waferScope = {
  label: '半导体硅片收入',
  periods: [['2022', 13.8], ['2023', 12.3], ['2024', 11.5], ['2025', 11.4]],
  growth: -1.2,
  detail: 'SEMI 硅片收入统计，含不同直径的半导体硅片。2026 年前三季度出货合计 106.04 亿平方英寸，比 2025 年同期高约 11.2%。',
  sources: ['semiWaferHistory', 'semiWafer', 'semiWaferQuarter'],
}
const equipmentScope = {
  label: '全球半导体制造设备销售',
  periods: [['2023', 106.3], ['2024', 117.1], ['2025', 135.1]],
  growth: 15.4,
  detail: '历史为全球设备账单。SEMI 于 2026 年 12 月预计 OEM 设备销售额 2026 年达 1,820 亿美元，2028 年达 2,790 亿美元。',
  sources: ['semiEquipment', 'semiForecast'],
}
const materialScope = {
  label: '全球晶圆制造材料收入',
  periods: [['2024', 43.5], ['2025', 45.8]],
  growth: 5.4,
  detail: 'SEMI 汇总晶圆制造用多种材料。2024 值以 2025 年披露同比反推。2025 年光刻材料和湿电子化学品为两位数增长。',
  sources: ['semiMaterials'],
}
const packagingMaterialScope = {
  label: '全球半导体封装材料收入',
  periods: [['2024', 25.1], ['2025', 27.4]],
  growth: 9.3,
  detail: 'SEMI 汇总封装基板、封装树脂等材料。2024 值以 2025 年披露同比反推。2025 年有机基板与先进封装需求支撑收入增长。',
  sources: ['semiMaterials'],
}

function materialsHistory(label, [y2022, y2023, y2024, y2025, y2026]) {
  return {
    label,
    periods: [['2022', y2022], ['2023', y2023], ['2024', y2024], ['2025 预测', y2025], ['2026 预测', y2026]],
    growth: (y2024 / y2023 - 1) * 100,
    detail: '历史与预测均来自 SEMI 2025 年 7 月数据版本。2025 和 2026 栏为该版本的预测值。',
    sources: ['semiMaterialOutlook', 'semiMaterials'],
  }
}

const testEquipmentScope = {
  label: '全球半导体测试设备销售',
  periods: [['2026 预测', 17.7], ['2027 预测', 23.5], ['2028 预测', 27.9]],
  detail: '2026 年 12 月 SEMI OEM 预测。2026 年预计同比增长 50.8%，2027 年金额按 33% 增速推算。',
  sources: ['semiForecast'],
}

const assemblyEquipmentScope = {
  label: '全球组装及封装设备销售',
  periods: [['2026 预测', 7.7], ['2027 预测', 9.6], ['2028 预测', 11.2]],
  detail: '2026 年 12 月 SEMI OEM 预测。2026 年预计同比增长 25.8%，2027 年金额按 25% 增速推算。',
  sources: ['semiForecast'],
}

export const publishedMarkets = {
  半导体硅片: waferScope,
  SOI衬底: materialsHistory('硅片含 SOI（合计）', [15.5, 14.1, 13.1, 13.2, 14.3]),
  掩模版: materialsHistory('光掩模', [5.5, 5.4, 5.6, 5.9, 6.2]),
  光刻胶: materialsHistory('光刻胶', [2.7, 2.4, 2.8, 3.0, 3.2]),
  光刻配套化学品: materialsHistory('光刻配套材料', [3.1, 2.7, 3.2, 3.5, 3.7]),
  湿电子化学品: materialsHistory('湿电子化学品', [3.4, 3.0, 3.2, 3.7, 4.1]),
  电子特气: materialsHistory('半导体工艺气体', [5.6, 5.9, 6.1, 6.4, 6.8]),
  溅射靶材: materialsHistory('溅射靶材', [1.0, 0.9, 1.0, 1.2, 1.3]),
  抛光垫: materialsHistory('CMP 抛光液与抛光垫（合计）', [3.0, 2.6, 3.2, 3.5, 3.9]),
  CMP抛光液: materialsHistory('CMP 抛光液与抛光垫（合计）', [3.0, 2.6, 3.2, 3.5, 3.9]),
  测试设备: testEquipmentScope,
  封装设备: assemblyEquipmentScope,
}

const segmentGroups = [
  ['cleanroom-epc', '晶圆厂厂务'],
  ['upw-systems', '超纯水系统|超纯工艺介质'],
  ['gas-chemical-delivery', '气体流量控制|高纯流体零件|前驱体输送系统'],
  ['exhaust-vacuum', '真空泵|真空阀|真空量测|真空密封件|废气处理设备'],
  ['rf-power-matching', '射频电源|远程等离子源'],
  ['silicon-wafers', '半导体硅片|SOI衬底'],
  ['photomasks', '掩模版|掩模防护膜|掩模制造设备'],
  ['photoresist', '光刻胶'],
  ['lithography-ancillaries', '光刻配套化学品'],
  ['electronic-gases', '电子特气|掺杂气体|薄膜前驱体'],
  ['wet-chemicals', '湿电子化学品'],
  ['cmp-materials', '抛光垫|抛光垫修整器|CMP耗材|CMP抛光液|CMP配方材料'],
  ['sputtering-targets', '溅射靶材'],
  ['abf-substrates', '封装基板|封装基板材料'],
  ['interconnect-solders', '封装互连材料'],
  ['molding-compounds', '封装材料'],
  ['leadframes', '引线框架'],
  ['plating-chemicals', '电镀化学品'],
  ['lithography-scanners', '光刻设备|精密运动与隔振|光刻光学|光刻光源'],
  ['track-systems', '涂胶显影设备'],
  ['etch-equipment', '干法刻蚀设备|等离子腔体零件|静电卡盘'],
  ['deposition-equipment', '薄膜沉积设备|热处理设备|陶瓷加热盘|真空传送设备'],
  ['cleaning-equipment', '晶圆清洗设备|去胶设备|兆声清洗|清洗耗材'],
  ['cmp-equipment', 'CMP设备'],
  ['ion-implant', '离子注入设备'],
  ['metrology-inspection', '检测与量测设备|温度量测部件|检测光学'],
  ['ate', '测试设备|可靠性测试设备'],
  ['probers-handlers', '探针台|探针卡|测试接口|测试耗材|测试分选机'],
  ['advanced-packaging-equipment', '封装设备|键合设备|划片设备|划片耗材|减薄设备|减薄耗材'],
]

export const marketGroupBySegment = Object.fromEntries(
  segmentGroups.flatMap(([id, names]) => names.split('|').map(name => [name, id])),
)

export const exactMarketSegments = new Set([
  '半导体硅片', '掩模版', '光刻胶', '光刻配套化学品', '电子特气', '湿电子化学品', '溅射靶材', '引线框架',
  '光刻设备', '涂胶显影设备', '干法刻蚀设备', '薄膜沉积设备', '晶圆清洗设备', 'CMP设备',
  '离子注入设备', '检测与量测设备', '测试设备', '封装设备', '超纯水系统',
])

export function contextMarket(stage, part) {
  if (part.segment === '半导体硅片' || ['silicon', 'crystal', 'wafer'].includes(stage.id)) return waferScope
  if (part.kind !== '材料' && ['dice', 'bond', 'package'].includes(stage.id)) return assemblyEquipmentScope
  if (part.kind !== '材料' && ['probe', 'test'].includes(stage.id)) return testEquipmentScope
  if (part.kind !== '材料') return equipmentScope
  return ['bond', 'package', 'test'].includes(stage.id) ? packagingMaterialScope : materialScope
}

export const stageResearch = {
  silicon: [
    '电子级多晶硅以前驱体高纯化及还原为核心。Wacker、Hemlock、Tokuyama 长期做电子级供货，晶体厂通常逐批控制硼、磷和金属杂质。',
    '国内已有工业硅、高纯石英和氯硅烷供给。电子级多晶硅需要按纯度、晶体使用率、下游客户与供货规模核对，光伏级产量不能用来推算。',
    '半导体硅片出货在 2025 年回升，面积增长而收入下滑，量价也受尺寸和产品组合影响。大尺寸晶圆复苏会向上游传导，但电子级多晶硅的细分销量需独立数据。',
  ],
  crystal: [
    '直拉炉与热场必须按晶体等级配套。较长晶棒和较大直径要求更稳的温场、液面控制与坩埚寿命。石英与石墨耗材的供应商还受纯度、颗粒和加工一致性约束。',
    '晶盛机电、欧晶科技和石英股份可作为设备或耗材的国产候选。须按对应的晶体尺寸、等级和客户认证确认适用性。',
    '300 毫米高规格晶圆需求提升，对拉晶工艺的氧含量、电阻率和晶体缺陷均匀性要求同步提高。',
  ],
  wafer: [
    '信越化学、SUMCO、GlobalWafers、Siltronic、SK Siltron 覆盖大尺寸硅片。不同厂的 300 毫米逻辑、存储、外延和测试片产线不能直接替换。',
    '沪硅产业和立昂微提供硅片或外延产品。验证重点包括批间一致性、表面颗粒、平坦度与客户长期良率。',
    '2026 年第三季度出货达 37.56 亿平方英寸。切磨抛设备、晶圆载具和耗材需求取决于晶圆规格与产线利用率。',
  ],
  oxidation: [
    'TEL、Kokusai Electric 和北方华创覆盖热处理设备。批式管式炉以吞吐量见长，单片系统强调温度和热预算控制。',
    '国内已有氧化或扩散设备商用，菲利华、凯德石英等布局石英制品。颗粒与微量污染需要结合量产设备长期验证。',
    '先进逻辑更重视界面和热预算，高堆叠存储对批式设备的产能与均匀性仍有需求。',
  ],
  deposition: [
    'Applied Materials、Lam、TEL 和 Kokusai 覆盖多种沉积工艺。ASM 在 ALD 有独立产品布局。PVD、PECVD、ALD 的腔体、温控和前驱体规格各异。',
    '北方华创、拓荆科技、微导纳米对应不同技术路线。拓荆 2026 半年报称多款先进工艺产品获得批量验收，适用层别和客户清单随产品变化。',
    'GAA、DRAM 与高层数 NAND 拉动多层薄膜与高深宽比结构。前驱体消耗及腔体备件随装机和配方变化。',
  ],
  coat: [
    'TEL 是 Track 主要供应商，SCREEN 也有产品。系统与曝光机节拍耦合，关键在均匀度、颗粒、化学品回收与烘烤稳定性。',
    '芯源微有前道 Track 产品。国产胶按 i-line、KrF、ArF 和 EUV 分别评估。鼎龙 2026 年披露的订单应按公告产品与验证范围解读。',
    '先进工艺提高涂胶显影与膜厚控制要求，订单可用于验证应用推进，下游长期良率需后续披露。',
  ],
  lithography: [
    'ASML 是商用 EUV 整机供应方，Nikon 和 Canon 也供应 DUV 或成熟工艺设备。光源、光学、掩模、隔振和对准需按平台协同验证。',
    '国产成熟曝光设备具备局部应用，浸没式 DUV 验收与批量装机证据仍有限。公开报道涉及 EUV 原型，商用交付需公开的合格芯片和设备验证。',
    'ASML 2026 年第三季度净销售额为 117 亿欧元。先进工艺需求上行推动低 NA 与 High-NA 扩产，产品组合仍要看节点和客户。',
  ],
  etch: [
    'Lam、TEL、Applied Materials 为干法刻蚀主要参与者。高深宽比存储刻蚀考验轮廓、选择比和腔间一致性，逻辑 GAA 还需要选择性去除。',
    '中微、北方华创已布局多类工艺设备。静电卡盘、射频电源、真空件和腔体同步评估寿命、颗粒与整机认证。',
    '刻蚀的价值量与工艺次数、深度、材料组合和装机后的备件消耗共同变化。',
  ],
  strip: [
    '屹唐、Lam 与 PSK 有相应去胶产品。氧等离子、还原型等离子及湿法分别用于不同残留和敏感材料。',
    '屹唐与盛美上海覆盖去胶或清洗平台。低损伤去胶要同时验证残留、铜或低介电材料损伤以及下游良率。',
    '先进材料组合使残留控制变严，去胶与湿洗的工序边界、设备搭配和耗材使用率随层别变化。',
  ],
  implant: [
    'Axcelis、Applied Materials 为主要离子注入设备商，高电流、高能与中电流需分开判断。电子特气的掺杂用途只是总市场的一部分。',
    '凯世通和中科信有国内产品或导入记录。长期束流稳定性、角度控制、颗粒及客户线别决定可替代范围。',
    '功率器件与特色工艺需求和先进逻辑设备不能合并比较，订单结构会随器件产品周期变化。',
  ],
  anneal: [
    '退火包括批式炉、RTP 和激光退火等路线。结深、掺杂激活与热预算决定设备选型。',
    '屹唐和北方华创覆盖部分热处理设备，先进应用还需验证片内温度一致性和长期良率。',
    '器件结构缩放提高温控和低热预算要求，特色器件的长周期高温工艺仍保有独立应用。',
  ],
  clean: [
    'SCREEN、TEL、Lam 和 ACM 等覆盖单片、槽式或其他清洗平台。近端流体件、兆声与超纯水影响颗粒控制。',
    '盛美上海、北方华创、芯源微等在具体设备上形成商用或导入。先进清洗还需考核图形损伤、交叉污染和化学品回收。',
    '工序增加和更严的颗粒容限提升清洗次数与材料耗用。厂务、设备和化学品同时扩产，收入归属各有边界。',
  ],
  cmp: [
    'Applied Materials 和 Ebara 等供应 CMP 设备。抛光液和抛光垫配方分铜、钨、氧化物等材料，垫的寿命与修整频率影响耗用。',
    '华海清科有 CMP 设备，安集科技、鼎龙股份分别覆盖抛光液与抛光垫等材料。批量导入证据要按材料体系和节点看。',
    '混合键合和多层互连提高表面平坦度与清洁度要求，前道 CMP 和先进封装 CMP 的需求结构随产线变化。',
  ],
  metal: [
    'Lam、Applied Materials 和 ACM 等覆盖部分金属化流程。阻挡层与种子层可由 PVD 等实现，填充靠电镀，最终再经平坦化。',
    '江丰电子供应部分高纯靶材，盛美上海布局电镀。铜互连、TSV 和 RDL 各自评估设备及化学品。',
    '先进封装推升 TSV 和 RDL 步骤需求，铜填充均匀性、空洞和缺陷控制决定工艺窗口。',
  ],
  inspect: [
    'KLA 在晶圆检测及过程控制覆盖较广，Hitachi High-Tech、Nova、ASML 和 Onto 等在各自量测或检测方向有布局。',
    '中科飞测、精测电子已有部分光学检测或量测产品。高端图形缺陷和电子束依然取决于灵敏度、吞吐和客户长期验证。',
    'KLA FY2026 的半导体过程控制分部收入为 122.45 亿美元，同比增长约 12%，反映的是一家公司的分部，不是行业总量。',
  ],
  probe: [
    '东京精密与 TEL 供应探针台，FormFactor、Technoprobe 和 Micronics Japan 等供应探针卡。测试系统、探针卡与晶圆探针台各有市场。',
    '旺矽科技、强一股份、长川科技等分布在探针或测试链条。高速内存、先进逻辑和常规器件的接口认证不同。',
    '高并测和高带宽需求使触点密度、信号完整性及温度控制成为关键，探针使用寿命影响耗材收入。',
  ],
  dice: [
    'DISCO、东京精密等覆盖切割、磨削或激光处理。刀片、研磨轮与胶带会随晶圆厚度、材料和良率要求变化。',
    '高测股份及其他切磨耗材厂商有相关制造能力。硅、SiC 与先进封装的验证和装机需分开检查。',
    '薄晶圆、有源侧保护和脆性材料推动隐形切割与低应力减薄，设备销售和耗材收入的增长节奏不同。',
  ],
  bond: [
    'Besi、EV Group、ASMPT 等覆盖不同键合路线。线焊、倒装、热压和混合键合的竞争结构和适用封装不同。',
    '国产设备已有传统键合场景布局，先进混合键合须核验叠对、表面处理、良率与产线节拍。',
    'HBM、多芯粒逻辑与 3D NAND 推动先进键合需求。晶圆对晶圆和芯粒对晶圆在良率、吞吐与对准上存在不同取舍。',
  ],
  package: [
    'TOWA、ASMPT、Yamada 等覆盖部分封装设备。Ibiden、Unimicron 等在高阶基板布局，材料体系则随可靠性和散热方案变化。',
    '国产封装线材、胶、引线框架和基板已有不同程度的导入。高层数 ABF 基板和高端塑封材料仍需按产品与客户认证核对。',
    'SEMI 报告 2025 年全球封装材料收入同比增长 9.3%，高速计算和存储带动高阶互连及材料需求。',
  ],
  test: [
    'Advantest 与 Teradyne 是主要 ATE 供应商，Cohu 等覆盖测试接口和分选设备。功率、射频、逻辑和存储机型各有边界。',
    '华峰测控、长川科技和金海通各有测试设备或分选产品。先进数字和高速存储仍须核对覆盖率、并测规模以及客户。',
    '复杂封装增加测试插入次数，高功率计算带来温度与测试时长要求。测试机、分选机与接口分别形成收入。',
  ],
}
