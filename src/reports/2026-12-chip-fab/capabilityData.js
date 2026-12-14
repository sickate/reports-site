// Topic IDs refer to processNodes in the November semiconductor atlas.
// Site links compare the kind of work shown at the site with work in China.
export const siteTopics = {
  quartzite: ['p41'],
  silicon: ['p41'],
  polysilicon: ['p41'],
  crystal: ['p30', 'p24'],
  fab: ['p1', 'p30', 'p5', 'p9', 'p10', 'p17'],
  porto: ['p44', 'p50', 'p53', 'p49', 'p55'],
  soi: ['p30'],
  memc: ['p30'],
  malta: ['p1', 'p30', 'p17', 'p5'],
  vermont: ['p1', 'p30', 'p5'],
  arizona: ['p0', 'p7', 'p11', 'p9', 'p17', 'p18'],
  'new-mexico': ['p44', 'p48', 'p49'],
};

export const stageTopics = {
  silicon: ['p41', 'p36'],
  crystal: ['p30', 'p24', 'p41'],
  wafer: ['p30', 'p11', 'p38', 'p25'],
  oxidation: ['p16', 'p24', 'p21'],
  deposition: ['p10', 'p11', 'p37', 'p20', 'p22', 'p19', 'p21', 'p25', 'p36', 'p24'],
  coat: ['p8', 'p32', 'p33', 'p38'],
  lithography: ['p5', 'p6', 'p7', 'p26', 'p27', 'p28', 'p29', 'p34', 'p35', 'p56'],
  etch: ['p9', 'p22', 'p20', 'p19', 'p24', 'p36', 'p21', 'p23'],
  strip: ['p13', 'p38', 'p20', 'p24', 'p23'],
  implant: ['p15', 'p36'],
  anneal: ['p16', 'p24', 'p36'],
  clean: ['p13', 'p38', 'p42', 'p23'],
  cmp: ['p14', 'p39', 'p13'],
  metal: ['p12', 'p10', 'p40', 'p38'],
  inspect: ['p17', 'p18', 'p43'],
  probe: ['p53', 'p55', 'p54', 'p25'],
  dice: ['p49', 'p46'],
  bond: ['p47', 'p48', 'p46', 'p44', 'p52'],
  package: ['p49', 'p52', 'p50', 'p51', 'p45', 'p44'],
  test: ['p53', 'p55', 'p54', 'p49'],
};

// Product categories link to relevant manufacturing topics even when the
// November atlas has no product-level comparison for the category.
export const sectorTopics = {
  foundry: ['p1', 'p0'],
  osat: ['p44', 'p53', 'p49', 'p55', 'p54'],
  'osat-midend': ['p45', 'p50', 'p47', 'p48', 'p46', 'p12'],
  eda: ['p56'],
  logic: ['p0', 'p44', 'p56'],
  memory: ['p2', 'p4', 'p3', 'p54'],
  power: ['p1', 'p31', 'p15', 'p16'],
  discrete: ['p1', 'p15', 'p16'],
  analog: ['p1', 'p53', 'p56'],
  mcu: ['p1', 'p56', 'p53'],
  rf: ['p1', 'p30', 'p31', 'p53'],
  cis: ['p1', 'p47', 'p17'],
  compound: ['p31', 'p11'],
  ddic: ['p1', 'p53'],
};

const materialTopics = {
  '电子特气': 'p36',
  '掺杂气体': 'p36',
  '湿电子化学品': 'p38',
  '电镀化学品': 'p38',
  '薄膜前驱体': 'p37',
  'CMP抛光液': 'p39',
  '溅射靶材': 'p40',
};

// The individual names matter here because the same process or market label
// can cover materially different equipment and chemicals.
const topicsByPart = {
  silicon: {
    '电子级多晶硅': ['p41'],
  },
  crystal: {
    '石英坩埚': ['p24'],
    '高纯石英砂': ['p41'],
  },
  wafer: {
    '外延生长反应器': ['p11'],
    '抛光硅片': ['p30'],
    '绝缘体上硅（SOI）': ['p30'],
    '前开式晶圆传送盒（FOUP）': ['p25'],
    '天车搬运系统（OHT）': ['p25'],
  },
  oxidation: {
    '石英炉管': ['p24'],
    '石英晶舟': ['p24'],
    '质量流量控制器（MFC）': ['p21'],
  },
  deposition: {
    '真空腔体基座': ['p19'],
    '晶圆加热盘': ['p22'],
    '陶瓷边缘环': ['p24'],
    '气体喷淋板': ['p22'],
    '腔盖': ['p19'],
    'CVD／PECVD 沉积设备': ['p10'],
    'ALD 沉积设备': ['p11'],
    'ALD 快速脉冲阀': ['p21'],
    '前驱体输送罐与蒸发器': ['p21'],
    '晶圆升降针': ['p24'],
    '远程等离子源': ['p20'],
    '真空传送机械手与负载锁': ['p25', 'p19'],
    '设备前端模块（EFEM）': ['p25'],
    '工艺气体输送子系统': ['p21'],
    '排气节流阀': ['p19'],
  },
  coat: {
    'KrF 光刻胶': ['p32'],
    'ArF 光刻胶': ['p32'],
    'EUV 光刻胶': ['p33'],
    '六甲基二硅氮烷（HMDS）': ['p38'],
    '丙二醇甲醚醋酸酯（PGMEA）': ['p38'],
    '氢氧化四甲铵显影液（TMAH）': ['p38'],
    '乙酸正丁酯（nBA）': ['p38'],
  },
  lithography: {
    '晶圆台': ['p29'],
    '投影反射镜组': ['p28'],
    '照明反射镜组': ['p28'],
    'EUV 光刻扫描机': ['p7'],
    '锡滴等离子体光源': ['p7'],
    'KrF／ArF 准分子激光源': ['p26'],
    'DUV 光刻机': ['p5', 'p6'],
    'EUV 掩模基板与掩模版': ['p35'],
    'DUV 透射掩模版': ['p34'],
    'EUV 掩模防护膜（Pellicle）': ['p35'],
    '电子束掩模写入设备': ['p34', 'p35'],
    '对准与调平传感器': ['p29'],
    'EUV 收集镜': ['p28'],
    '晶圆交换机械手': ['p25'],
  },
  etch: {
    '真空腔体基座': ['p19'],
    '静电卡盘（ESC）': ['p22'],
    '聚焦环': ['p24'],
    '气体喷淋板': ['p22'],
    'ICP 感应线圈': ['p20'],
    '等离子刻蚀机': ['p9'],
    '射频发生器与阻抗匹配器': ['p20'],
    '腔体内衬与耐等离子涂层': ['p24', 'p19'],
    '循环冷却机组': ['p23'],
    '干式真空泵': ['p19'],
    '涡轮分子泵': ['p19'],
    '蝶式压力控制阀与隔离阀': ['p19'],
    '全氟醚橡胶密封圈（FFKM）': ['p19'],
    '尾气处理装置': ['p23'],
    '工艺气体输送子系统': ['p21'],
    '背面氦气与冷却回路': ['p22'],
  },
  strip: {
    '真空腔体基座': ['p19'],
    '石英导流板': ['p24'],
    '远程等离子源': ['p20'],
    '气体接头': ['p21'],
    '干式去胶设备': ['p13'],
    '单片湿法去胶机': ['p13'],
    '有机废气排放与治理系统': ['p23', 'p42'],
  },
  anneal: {
    '石英窗口': ['p24'],
    '毫秒闪光与激光退火': ['p16'],
  },
  clean: {
    '兆声换能器': ['p13'],
    '槽式湿法清洗设备': ['p13'],
    '超纯水制备与分配系统': ['p42'],
    '超纯水（UPW）': ['p42'],
    '柠檬酸与络合清洗剂': ['p39', 'p38'],
    '电子气体柜与气体监测': ['p42', 'p21'],
    '洁净室空调与末端过滤': ['p42'],
    '酸碱排气与废液收集': ['p23', 'p42'],
  },
  cmp: {
    '抛光垫': ['p39'],
    '金刚石修整盘': ['p39'],
    '铜抑制剂（如苯并三唑 BTA）': ['p39'],
    '抛光后刷洗与干燥模块': ['p13'],
  },
  metal: {
    '单片铜电镀设备': ['p12'],
    'PVD 磁控溅射设备': ['p10'],
  },
  inspect: {
    '检测物镜': ['p17'],
    '照明与探测光路': ['p17'],
    '光学缺陷检测设备': ['p17'],
    '电子束复判与关键尺寸扫描电镜': ['p18'],
    '套刻与光学关键尺寸量测': ['p17'],
    '椭偏与薄膜厚度量测': ['p17'],
  },
  probe: {
    '探针卡': ['p55'],
    '测试头接口': ['p55'],
    '测试头': ['p53'],
    '晶圆自动搬运与对准': ['p53', 'p25'],
  },
  dice: {
    '晶圆背磨设备': ['p46'],
    '激光／隐形划片设备': ['p49'],
    '等离子划片设备': ['p49'],
  },
  bond: {
    '晶圆对晶圆混合键合机': ['p47'],
    '芯片对晶圆混合键合机': ['p48'],
    '热压键合与倒装机': ['p48'],
    '装片银浆与芯片粘结膜': ['p52'],
    '临时键合胶与载板': ['p46'],
  },
  package: {
    '封装基板与裸片': ['p50'],
    '环氧模塑料（EMC）': ['p52'],
    'ABF 封装积层膜': ['p51'],
    'BT 树脂铜箔基材': ['p50'],
    '底部填充胶（Underfill）': ['p52'],
    '感光聚酰亚胺／PBO': ['p52'],
    '晶圆级凸点与重布线设备': ['p50', 'p49', 'p12'],
    '硅通孔处理设备': ['p45'],
  },
  test: {
    '测试插座': ['p55'],
    '负载板': ['p55'],
    '测试头': ['p53'],
    '弹簧探针与导电弹性体': ['p55'],
    '外观检测与编带': ['p49'],
  },
};

export function partTopics(stage, part) {
  if (!stage || !part) return [];

  const stageId = typeof stage === 'string' ? stage : stage.id;
  const stageParts = topicsByPart[stageId];
  if (stageParts && Object.hasOwn(stageParts, part.name)) return stageParts[part.name];

  if (part.kind === '材料' && Object.hasOwn(materialTopics, part.segment)) {
    return [materialTopics[part.segment]];
  }
  return [];
}
