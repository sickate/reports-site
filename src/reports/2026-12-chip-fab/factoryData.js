const tana = {
  title: 'Elkem · Tana 矿山与石英岩产品',
  url: 'https://www.elkem.com/about-elkem/worldwide-presence/norway/elkem-tana/',
};
const holla = {
  title: 'WACKER 2021 年报 · Holla 金属硅与德国工厂',
  url: 'https://reports.wacker.com/2021/annual-report/sustainable-solutions/renewable-substances-for-chemical-processes.html',
};
const burghausen = {
  title: 'WACKER 2025 年报 · Burghausen 半导体级多晶硅产线',
  url: 'https://reports.wacker.com/2025/annual-report/for-our-shareholders/highlights-from-2025.html',
};
const siltronic = {
  title: 'Siltronic · 弗赖贝格拉晶厂和 300 mm 硅片制造',
  url: 'https://www.siltronic.com/en/press/press-releases/siltronic-inaugurates-extension-to-crystal-pulling-hall-at-freiberg-site.html',
};
const siltronicPurchasing = {
  title: 'Siltronic 2021 年报 · 多晶硅采购与长期协议',
  url: 'https://origin.siltronic.com/fileadmin/investorrelations/HV_2022/03_Siltronic_Annual_Report_2021.pdf#page=169',
};
const siltronicPurchasing2025 = {
  title: 'Siltronic 2025 年报 · 对 WACKER 的采购及长期协议',
  url: 'https://www.siltronic.com/fileadmin/investorrelations/2025/Q4/260312_Siltronic_Geschaeftsbericht_2025_safe.pdf#page=153',
};
const dresden = {
  title: 'GlobalFoundries · 德累斯顿晶圆制造能力',
  url: 'https://gf.com/manufacturing/dresden/',
};
const porto = {
  title: 'GlobalFoundries 与 Amkor · 2024 年波尔图合作与产线移转',
  url: 'https://gf.com/news-and-events/news/amkor-and-globalfoundries-cut-ribbon-on-strategic-cooperation-in-portugal/',
};
const soitecAgreement = {
  title: 'GlobalFoundries 20-F 附件 4.11 · 2023 年 FD-SOI 采购补充协议',
  url: 'https://investors.gf.com/static-files/cc73efd0-09c1-442a-b4dd-0bcb74610e31#page=146',
};
const memcAgreement = {
  title: 'GlobalFoundries 与 GlobalWafers · 2021 年 SOI 厂际供货协议',
  url: 'https://investors.gf.com/news-releases/news-release-details/globalfoundries-and-globalwafers-partnering-expand-semiconductor',
};
const intelArizona = {
  title: 'Intel · Fab 52、Intel 18A 与两地制造分工',
  url: 'https://www.intel.com/content/www/us/en/newsroom/news/client-computing/intel-unveils-panther-lake-architecture-first-ai-pc-platform-built-on-18a.html',
};
const intelPackaging = {
  title: 'Intel · Rio Rancho Foveros 贴装和封装单颗化',
  url: 'https://www.intel.com/content/www/us/en/newsroom/news/intel-foundry/intels-us-advanced-packaging-enables-next-generation-ai-semiconductors.html',
};

const fabSteps = [
  'oxidation', 'deposition', 'coat', 'lithography', 'etch', 'strip',
  'implant', 'anneal', 'clean', 'cmp', 'metal', 'inspect',
];

export const sites = [
  {
    id: 'quartzite',
    name: 'Elkem Tana 石英岩矿',
    short: 'Tana 矿山',
    city: '挪威 · Austertana（Tana）',
    company: 'Elkem',
    kind: '石英岩开采',
    input: '含石英的岩层',
    output: '分级的块状石英岩（主要成分为 SiO₂）',
    processes: [
      '露天开采、破碎和分级，交付适于工业炉料的不同规格。',
      '矿石提供硅原子来源。拉晶用石英坩埚是另一路石英制品。',
    ],
    steps: ['silicon'],
    sources: [
      tana,
      { title: '挪威地质调查局 · 石英资源与冶炼用途', url: 'https://www.ngu.no/en/geological-resources/quartz-resources-norway' },
    ],
  },
  {
    id: 'silicon',
    name: 'WACKER Holla 金属硅厂',
    short: 'Holla 冶炼',
    city: '挪威 · Kyrksæterøra（Heim）',
    company: 'WACKER',
    kind: '金属硅冶炼',
    input: '块状石英、煤等碳质还原料、电力',
    output: '冶金级硅（金属硅）',
    processes: [
      '以电炉和碳质还原料将二氧化硅转化为液态硅，再冷却。',
      'WACKER 2025 年报记载，Holla 已开始以生物碳替代部分化石煤。',
    ],
    steps: ['silicon'],
    sources: [
      holla,
      { title: 'WACKER 2025 年报 · Holla 冶炼用生物碳', url: burghausen.url },
      { title: '挪威企业登记局 · Holla 工厂登记地址', url: 'https://virksomhet.brreg.no/nb/oppslag/underenheter/873175702' },
    ],
  },
  {
    id: 'polysilicon',
    name: 'WACKER Burghausen 多晶硅厂',
    short: 'Burghausen 提纯',
    city: '德国 · Burghausen',
    company: 'WACKER',
    kind: '电子级多晶硅',
    input: '冶金级硅、氯化氢、氢气',
    output: '超纯半导体级多晶硅料',
    processes: [
      '将金属硅转成三氯氢硅，蒸馏分离杂质，再以气相沉积得到多晶硅。',
      '2025 年启用的 Etching Line Next 用于清洁半导体级多晶硅。',
    ],
    steps: ['silicon'],
    sources: [
      burghausen,
      { title: 'WACKER 2022 年报 · Burghausen 超纯多晶硅制程', url: 'https://reports.wacker.com/2022/annual-report/sustainable-solutions/purity-is-our-recipe-for-success.html' },
    ],
  },
  {
    id: 'crystal',
    name: 'Siltronic 弗赖贝格拉晶与硅片厂',
    short: 'Freiberg 拉晶',
    city: '德国 · Freiberg',
    company: 'Siltronic',
    kind: '单晶拉制与硅片',
    input: '高纯多晶硅、籽晶及石英坩埚等辅材',
    output: '300 mm 单晶硅棒和洁净、抛光的硅片',
    processes: [
      '拉制单晶硅棒，并在同一厂区制成半导体硅片。',
      '硅片工序包括多线切片、倒角、研磨、表面蚀刻与抛光。',
    ],
    steps: ['crystal', 'wafer'],
    sources: [
      siltronic,
      { title: 'Siltronic · 硅片产品与制造工序', url: 'https://www.siltronic.com/en/products' },
      siltronicPurchasing2025,
    ],
  },
  {
    id: 'fab',
    name: 'GlobalFoundries 德累斯顿 Fab 1',
    short: 'Dresden 晶圆厂',
    city: '德国 · Dresden',
    company: 'GlobalFoundries',
    kind: '晶圆前道制造',
    input: '与制程适配的 300 mm 衬底，例如 22FDX 使用的 FD-SOI',
    output: '已形成器件和互连的晶圆',
    processes: [
      '通过沉积、光刻、刻蚀、注入和互连等反复工序制造电路。',
      '厂址支持 22FDX 等特色平台。各平台按自身规格选择衬底与工艺。',
    ],
    steps: fabSteps,
    sources: [dresden, soitecAgreement, porto],
  },
  {
    id: 'porto',
    name: 'Amkor Technology Portugal（ATEP）',
    short: 'Porto 封装测试',
    city: '葡萄牙 · Vila do Conde（波尔图地区）',
    company: 'Amkor Technology',
    kind: '晶圆测试与封装终测',
    input: '已加工的半导体晶圆、封装基板等材料',
    output: '经组装、终测和分档的封装芯片',
    processes: [
      '晶圆凸点和电测分选，以及倒装组装、晶圆级封装与封装后测试。',
      '波尔图大学 2020 年驻厂项目记录了扇出封装线的晶圆切割、裸片重构和成品单颗化。',
      '2024 年联合公告记录从德累斯顿移入的 300 mm 凸点与分选设备，以及客户产品开始认证。切割、组装及终测是该工厂的能力，公告披露的合作环节以凸点和分选为主。',
    ],
    steps: ['probe', 'dice', 'bond', 'package', 'test'],
    sources: [
      porto,
      { title: 'Amkor · 葡萄牙厂的封装与测试能力', url: 'https://amkor.com/amkor-technology-portugal/' },
      { title: 'Amkor · 葡萄牙凸点、探针、组装和终测共址', url: 'https://amkor.com/services/wafer-bumping/' },
      { title: '波尔图大学 · 2020 年 ATEP 驻厂项目，第 1.2 节', url: 'https://sigarra.up.pt/fcnaup/en/pub_geral.show_file?pi_doc_id=280010#page=18' },
    ],
  },
  {
    id: 'soi',
    name: 'Soitec Bernin 2 衬底厂',
    short: 'Bernin SOI',
    city: '法国 · Bernin',
    company: 'Soitec',
    kind: '工程衬底制造',
    input: '符合规格的硅片与氧化层',
    output: '300 mm 绝缘体上硅（SOI）衬底',
    processes: [
      '采用 Smart Cut 等技术将薄单晶层转移到支撑片上，形成埋氧层上的器件硅层。',
      'Bernin 2 提供 FD-SOI、RF-SOI、光子与成像用 SOI。',
    ],
    steps: ['wafer', 'bond'],
    sources: [
      { title: 'Soitec · Bernin 2 工厂产品与尺寸', url: 'https://www.soitec.com/home/technology/manufacturing/semiconductor-fabs-mvc' },
      { title: 'Soitec · Smart Cut 单晶层转移技术', url: 'https://www.soitec.com/home/technology/innovation/smart-cut' },
      soitecAgreement,
    ],
  },
  {
    id: 'memc',
    name: 'GlobalWafers MEMC 密苏里 SOI 厂',
    short: 'MEMC 衬底',
    city: '美国 · O’Fallon（密苏里州）',
    company: 'GlobalWafers',
    kind: '工程衬底制造',
    input: '硅片及 SOI 加工所需材料',
    output: '200 mm 与 300 mm SOI 晶圆衬底',
    processes: [
      '制造 SOI 衬底。2021 年供货协议包含扩充 200 mm 线以及增建 300 mm 线。',
      '美国 NIST 披露的 CHIPS 项目也将此处列为 300 mm SOI 设施。',
    ],
    steps: ['wafer'],
    sources: [
      { title: 'MEMC · O’Fallon 厂 200 mm 与 300 mm SOI 衬底', url: 'https://www.memc.com/overview-locations/' },
      { title: '美国 NIST · GlobalWafers 密苏里州项目', url: 'https://www.nist.gov/chips/globalwafers-missouri-st-peters' },
      memcAgreement,
    ],
  },
  {
    id: 'malta',
    name: 'GlobalFoundries Malta Fab 8',
    short: 'Malta 晶圆厂',
    city: '美国 · Malta（纽约州）',
    company: 'GlobalFoundries',
    kind: '300 mm 晶圆前道',
    input: '300 mm 衬底，部分平台采用 RF-SOI',
    output: '完成前道加工的射频、光子或其他特色工艺晶圆',
    processes: [
      '运行 300 mm 晶圆制造平台，覆盖射频和硅光子等应用。',
      '2021 年供货协议将 Fab 8 列为 MEMC 密苏里产 300 mm SOI 晶圆的接收厂。',
    ],
    steps: fabSteps,
    sources: [
      memcAgreement,
      { title: 'GlobalFoundries · 射频制造厂址与工艺', url: 'https://gf.com/technologies/rf/' },
    ],
  },
  {
    id: 'vermont',
    name: 'GlobalFoundries Vermont Fab 9',
    short: 'Vermont 晶圆厂',
    city: '美国 · Essex Junction（佛蒙特州）',
    company: 'GlobalFoundries',
    kind: '200 mm 晶圆前道',
    input: '200 mm 衬底，部分平台采用 RF-SOI',
    output: '完成前道加工的特色工艺晶圆',
    processes: [
      '运行成熟 200 mm 晶圆产线，厂区也是 RF-SOI 等工艺的制造基地。',
      '2021 年供货协议将 Fab 9 列为 MEMC 密苏里产 200 mm SOI 晶圆的接收厂。',
    ],
    steps: fabSteps,
    sources: [
      memcAgreement,
      { title: 'GlobalFoundries · Burlington 地区 Fab 9 制造能力', url: 'https://gf.com/manufacturing/burlington/' },
    ],
  },
  {
    id: 'arizona',
    name: 'Intel Ocotillo Fab 52',
    short: 'Arizona 晶圆厂',
    city: '美国 · Chandler（亚利桑那州）',
    company: 'Intel',
    kind: '先进逻辑晶圆制造',
    input: '符合 Intel 18A 规格的 300 mm 硅晶圆',
    output: '形成处理器芯粒电路的晶圆',
    processes: [
      '在 Intel 18A 产线制造采用 RibbonFET 与背面供电的逻辑芯粒。',
      'Intel 点名 Fab 52 生产 Panther Lake、Clearwater Forest 等产品的 18A 部分。',
    ],
    steps: fabSteps,
    sources: [intelArizona],
  },
  {
    id: 'new-mexico',
    name: 'Intel Rio Rancho Fab 9 / Fab 11x',
    short: 'Rio Rancho 封装',
    city: '美国 · Rio Rancho（新墨西哥州）',
    company: 'Intel',
    kind: '先进封装与单颗化',
    input: '已制造的不同芯粒和封装用中介层',
    output: '已组装并单颗化的多芯粒封装',
    processes: [
      '同厂区量产 3D 先进封装。以 Foveros 贴装工艺将多颗芯粒集成至承载晶圆。',
      'Intel 公开的厂内工艺包括贴装后的水冷刀片切割，使封装晶圆分离为单颗封装。',
    ],
    steps: ['dice', 'bond', 'package'],
    sources: [
      intelPackaging,
      { title: 'Intel · 2024 年 Rio Rancho Fab 9 投产', url: 'https://www.intel.com/content/www/us/en/newsroom/news/intel-opens-fab-9-new-mexico.html' },
    ],
  },
];

export const route = ['quartzite', 'silicon', 'polysilicon', 'crystal', 'fab', 'porto'];

export const edges = [
  {
    from: 'quartzite', to: 'silicon', level: 'process',
    label: '块状石英岩',
    note: 'Tana 出产可作冶炼原料的石英岩，Holla 使用石英炉料。现有引文只证实两地各自的供料与冶炼能力。',
    url: tana.url,
  },
  {
    from: 'silicon', to: 'polysilicon', level: 'site',
    label: '金属硅 · 厂际运输',
    note: 'WACKER 2021 年报明确记载，挪威 Holla 金属硅运往德国 Burghausen 和 Nünchritz，作为多晶硅及有机硅原料。',
    url: holla.url,
  },
  {
    from: 'polysilicon', to: 'crystal', level: 'company',
    label: '多晶硅 · 企业采购',
    note: 'Siltronic 2021 年报明确披露向 WACKER 采购多晶硅，2025 年报继续披露双方的原料采购与长期协议。Burghausen 与 Freiberg 为相应工序的代表厂址。',
    url: siltronicPurchasing.url,
  },
  {
    from: 'crystal', to: 'fab', level: 'process',
    label: '半导体硅片',
    note: '硅片进入晶圆厂前需满足其衬底规格。此连线示意材料如何进入前道，22FDX 等路线还需要指定的工程衬底。',
    url: dresden.url,
  },
  {
    from: 'fab', to: 'porto', level: 'site',
    label: '凸点与分选 · 产线移转',
    note: '2024 年 1 月联合公告披露，自 2023 年 2 月起德累斯顿已向波尔图移转 50 台设备，涉及 300 mm 凸点与分选，首批客户产品开始认证。公告的厂际证据是产线移转及认证进展。',
    url: porto.url,
  },
  {
    from: 'soi', to: 'fab', level: 'company',
    label: 'FD-SOI · 采购协议',
    note: 'GF 2023 年 20-F 的 FD-SOI 采购补充协议明确引用 Dresden Module One 的采购附件。采购方有厂址对应，所引文件仅列 Soitec 的公司地址，Bernin 2 是具备该产品能力的工厂。',
    url: soitecAgreement.url,
  },
  {
    from: 'memc', to: 'malta', level: 'site',
    label: '300 mm SOI · 合同指定',
    note: '2021 年 6 月，双方公告将密苏里 O’Fallon 的 MEMC 厂列为产地，纽约州 Fab 8 列为 300 mm SOI 衬底的合同接收厂。公告披露的是约定用途与目的地。',
    url: memcAgreement.url,
  },
  {
    from: 'memc', to: 'vermont', level: 'site',
    label: '200 mm SOI · 合同指定',
    note: '2021 年 6 月，双方公告将密苏里 O’Fallon 的 MEMC 厂列为产地，佛蒙特州 Fab 9 列为 200 mm SOI 衬底的合同接收厂。',
    url: memcAgreement.url,
  },
  {
    from: 'arizona', to: 'new-mexico', level: 'company',
    label: '逻辑晶圆与先进封装',
    note: 'Intel 2025 年 10 月公告同时披露亚利桑那制造和新墨西哥封装的集团分工。Fab 52 与 Rio Rancho 分别展示这些能力，公告未指明对应批次或直接交接。',
    url: intelArizona.url,
  },
];
