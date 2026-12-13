import { stages } from './catalog.js';

function parts(stageId, entries) {
  const stage = stages.find(({ id }) => id === stageId);
  return entries.map(entry => typeof entry === 'string'
    ? stage.parts.find(({ name }) => name === entry)
    : entry);
}

export const precisionParts = {
  lithography: parts('lithography', [
    '锡滴等离子体光源',
    {
      name: 'EUV 收集镜', kind: '组件', segment: '光刻光学', vendors: ['ZEISS'],
      role: '凹面多层反射镜收集锡等离子体辐射，将可用 EUV 光送到照明系统的入口。',
    },
    'EUV 掩模基板与掩模版',
    'EUV 掩模防护膜（Pellicle）',
    '对准与调平传感器',
    {
      name: '晶圆交换机械手', kind: '组件', segment: '晶圆自动搬运', vendors: ['ASML'],
      role: '在设备进出片处接取晶圆，通过负载锁完成大气侧与真空侧的交接。',
    },
  ]),
  etch: parts('etch', [
    '射频发生器与阻抗匹配器',
    '腔体内衬与耐等离子涂层',
    '涡轮分子泵',
    '蝶式压力控制阀与隔离阀',
    '电容薄膜真空计',
    {
      name: '背面氦气与冷却回路', kind: '组件', segment: '静电卡盘', vendors: ['Shinko Electric'],
      role: '将氦气送入片背与静电卡盘间隙，改善传热。卡盘底部的独立液冷通道带走热量。',
    },
  ]),
  deposition: parts('deposition', [
    'ALD 快速脉冲阀',
    '前驱体输送罐与蒸发器',
    '晶圆升降针',
    '远程等离子源',
    '真空传送机械手与负载锁',
    {
      name: '排气节流阀', kind: '组件', segment: '真空阀', vendors: ['VAT Group'],
      role: '在排气侧改变开口导通能力，与真空计和抽气系统配合调节腔内压力。',
    },
  ]),
};

export const precisionSources = [
  { name: 'ASML · EUV 光刻机、负载锁与晶圆交换', url: 'https://www.asml.com/en/products/euv-lithography-systems' },
  { name: 'ZEISS · EUV 收集、照明与投影光学', url: 'https://www.zeiss.com/semiconductor-manufacturing-technology/inspiring-technology/euv-lithography.html' },
  { name: 'SHINKO · 静电卡盘背面供气与水冷结构', url: 'https://patentimages.storage.googleapis.com/32/48/c7/762d360fdfece7/US20100220425A1.pdf' },
  { name: 'VAT · CVD／ALD 蝶式压力控制阀', url: 'https://www.vatgroup.com/series/butterfly-control-vacuum-valve?_locale=en' },
];
