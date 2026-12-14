import { profiles as a } from './profiles-a.js';
import { profiles as b } from './profiles-b.js';
import { profiles as c } from './profiles-c.js';
import { issuers, membership, asOf } from './cnSnapshot.js';

export { asOf };
export const aralTheme = 'https://aral.instap.net/themes?code=cn-semi-manufacturing';
export const categories = [
  [
    'foundry',
    '晶圆代工',
    '制造服务',
    '晶圆厂把设计版图变成电路。比较逻辑与特色工艺时，先看晶圆尺寸和工艺平台，再看产能利用率、平均售价和折旧。',
    ['lithography', 'etch', 'deposition', 'inspect'],
  ],
  [
    'osat',
    '封装测试',
    '制造服务',
    '封装把裸片连接到外部系统，独立测试厂则按测试工时和设备能力提供服务。两类企业的资本开支和利用率不能简单并列。',
    ['probe', 'dice', 'bond', 'package', 'test'],
  ],
  [
    'osat-midend',
    '中道先进封装',
    '制造服务',
    '从晶圆到封装之间，凸点负责电接触，重布线层（RDL）改变焊点位置，硅通孔（TSV）提供垂直连接。关注线宽、间距与量产良率。',
    ['metal', 'cmp', 'bond', 'probe'],
  ],
  [
    'eda',
    'EDA / IP / 设计服务',
    '设计使能',
    'EDA 工具支持设计与验证，IP 提供可复用模块，设计服务公司协助流片和量产。区分软件授权、版税和代采晶圆的收入。',
    ['lithography', 'inspect', 'probe'],
  ],
  [
    'logic',
    '逻辑与计算',
    '芯片产品',
    'CPU、GPU、FPGA、AI 加速器与 SoC 对应不同负载。比较芯片时还要看软件生态、内存带宽与封装互连。',
    ['lithography', 'etch', 'metal', 'bond'],
  ],
  [
    'memory',
    '存储芯片与模组',
    '芯片产品',
    '区分 NOR、NAND、DRAM 等芯片的设计与制造，以及控制器、固件和模组集成。存储价格、库存成本与出货容量会同时影响业绩。',
    ['deposition', 'etch', 'bond', 'test'],
  ],
  [
    'power',
    '功率半导体',
    '芯片产品',
    'MOSFET、IGBT 和功率模块承担电能转换。对比耐压等级、晶圆面积、散热与车规认证进度，区分芯片自制和外购。',
    ['implant', 'anneal', 'metal', 'package'],
  ],
  [
    'discrete',
    '分立器件',
    '芯片产品',
    '二极管、整流桥、晶闸管与保护器件的应用不同。除了电流与耐压，还要看可靠性、封装成本和客户认证。',
    ['implant', 'anneal', 'dice', 'test'],
  ],
  [
    'analog',
    '模拟与电源管理',
    '芯片产品',
    '信号链芯片采集和转换信号，电源管理芯片控制供电。精度、噪声、效率与客户导入周期通常比单一制程节点更有解释力。',
    ['oxidation', 'implant', 'metal', 'test'],
  ],
  [
    'mcu',
    'MCU 与嵌入式控制',
    '芯片产品',
    '微控制器把处理器、存储和接口集成在一起。电机控制、工业控制与安全芯片还依赖配套算法和开发工具。',
    ['deposition', 'implant', 'probe', 'test'],
  ],
  [
    'rf',
    '射频与连接',
    '芯片产品',
    '射频前端负责放大和切换信号，连接芯片实现无线协议与基带处理。集成模组的价值还取决于滤波、封装和调试。',
    ['etch', 'metal', 'package', 'test'],
  ],
  [
    'cis',
    '图像传感与光电',
    '芯片产品',
    '图像传感器把光转换为电信号。区分像素设计、晶圆工艺与晶圆级封装，追踪背照式、堆叠式和车载应用进展。',
    ['implant', 'clean', 'bond', 'inspect'],
  ],
  [
    'compound',
    '化合物半导体',
    '芯片产品',
    'SiC、GaN 与 GaAs 用于功率、射频和光电等场景。衬底、外延、器件与模块属于不同角色，硅基设备模型只用于理解共通工序。',
    ['wafer', 'deposition', 'etch', 'dice'],
  ],
  [
    'ddic',
    '显示驱动',
    '芯片产品',
    '驱动芯片把数字信号变为控制面板像素的电信号。LCD、OLED 和 LED 屏的驱动方案不同，部分产品还需金凸点、玻璃或薄膜覆晶封装。',
    ['metal', 'probe', 'bond', 'test'],
  ],
].map(([id, name, group, intro, steps]) => ({ id, name, group, intro, steps, symbols: membership[id] }));

const aliases = {
  'SZ.300223': '北京君正',
  'SH.688347': '华虹公司 华虹半导体',
  'SH.603501': '韦尔股份',
  'SH.688981': 'SMIC',
  'SH.600584': 'JCET',
  'SH.688820': '盛合晶微 中芯长电',
  'SH.603986': 'GigaDevice',
  'SH.688018': 'Espressif',
  'SH.688521': 'VeriSilicon',
};
const profiles = { ...a, ...b, ...c };
export const companies = Object.fromEntries(
  Object.entries(issuers).map(([symbol, issuer]) => [
    symbol,
    {
      ...issuer,
      ...profiles[symbol],
      symbol,
      alias: aliases[symbol] || '',
      sectors: categories.filter((c) => c.symbols.includes(symbol)),
    },
  ]),
);
export const domesticSearch = [
  ...categories.map((s) => ({ sector: s.id, label: s.name, terms: [s.name, s.id, s.group] })),
  ...Object.values(companies).map((s) => ({
    sector: s.sectors[0].id,
    ticker: s.symbol,
    label: s.name,
    terms: [s.symbol, s.name, s.alias, s.product],
  })),
];

export function resultsFor(company, period) {
  const row = company.rows.find((r) => r[0] === period);
  if (!row) return {};
  const previous = String(Number(period.slice(0, 4)) - 1) + period.slice(4);
  const base = company.rows.find((r) => r[0] === previous)?.[1];
  const [, sales, profit, margin, date] = row;
  return {
    sales: Number.isFinite(sales) ? sales / 1e8 : null,
    profit: Number.isFinite(profit) ? profit / 1e8 : null,
    margin: margin === null ? null : margin * 100,
    growth: base > 0 && Number.isFinite(sales) ? (sales / base - 1) * 100 : null,
    date,
  };
}
const ddic =
  'https://vip.stock.finance.sina.com.cn/corp/view/vCB_AllBulletinDetail.php?id=9253886&stockid=688593';
export const transactions = [
  [
    'SH.688249',
    'SH.688593',
    '晶圆采购',
    '新相微招股书披露，2022 年向晶合集成采购晶圆 19,281.92 万元，占当年采购总额的 37.29%。',
    ddic,
  ],
  [
    'SH.688403',
    'SH.688593',
    '封装测试',
    '新相微招股书披露，2022 年向汇成股份采购封测服务 3,723.58 万元，占当年采购总额的 7.20%。',
    ddic,
  ],
  [
    'SH.688981',
    'SH.688691',
    '晶圆采购',
    '灿芯股份 2025 年报将向中芯国际及其子公司采购晶圆列为关联交易。',
    'https://money.finance.sina.com.cn/corp/view/vCB_AllBulletinDetail.php?id=12101550&stockid=688691',
  ],
  ...[
    '603986',
    '688385',
    '688107',
    '300782',
    '688766',
    '603893',
    '688052',
    '688220',
    '688608',
    '688153',
    '300327',
    '300223',
    '600584',
    '688362',
    '002185',
    '002156',
  ].map((code) => [
    'SH.688372',
    (code.startsWith('6') ? 'SH.' : 'SZ.') + code,
    '独立测试',
    '伟测科技 2024 年半年报列举的典型客户，未指定产品批次和合同金额。',
    'https://static.cninfo.com.cn/finalpage/2024-08-30/1221051432.PDF#page=14',
  ]),
];
