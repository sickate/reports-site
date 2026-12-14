import { processNodes, sourceRegistry } from '../2026-11-china-semiconductor/atlasData.js';
import { evidence } from './capabilityEvidence.js';

export const grades = {
  1: ['相对强项', '已有商用基础，部分产品具备竞争力'],
  2: ['局部突破', '已有产品或客户导入，高端规格仍有差距'],
  3: ['高端差距', '先进产品仍在追赶，需看量产和客户验证'],
  4: ['量产待证', '关键量产能力缺少可核对的公开证据'],
  U: ['资料不足', '品类差异大或缺少可比数据，暂不判断'],
};
export const reference = '/reports/2026-11-china-semiconductor';
export const topics = processNodes.map((n) => ({
  ...n,
  ...(n.id === 'p22' ? { cn: '珂玛单极静电卡盘已小批量生产，多区加热型号初步验证。' } : {}),
  ...(n.id === 'p20' ? { cn: '部分射频电源和匹配器已产业化，新平台分机型验证。' } : {}),
  grade: String(n.gap ?? 'U'),
  proof: evidence[n.id],
  sources: n.sourceIds.map((k) =>
    k === 'baseline' ? ['11 月中国半导体专题 · 定性研究', reference] : sourceRegistry[k],
  ),
}));
export const topicById = Object.fromEntries(topics.map((t) => [t.id, t]));
export const highlights = [
  [
    '相对强项',
    '1',
    [
      ['p9', '等离子刻蚀'],
      ['p10', 'PECVD'],
      ['p14', 'CMP'],
      ['p1', '特色代工'],
    ],
  ],
  [
    '局部突破',
    '2',
    [
      ['p30', '300 mm 硅片'],
      ['p32', 'ArF 光刻胶'],
      ['p11', 'ALD'],
      ['p44', '先进封装'],
    ],
  ],
  [
    '高端缺口',
    '3',
    [
      ['p7', 'EUV 整机'],
      ['p6', '浸没式 DUV'],
      ['p17', '图形检测'],
      ['p54', 'HBM 测试'],
    ],
  ],
];
