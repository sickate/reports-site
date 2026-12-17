import america from './america.js';
import international from './international.js';

const childress = {
  site: 'Childress', region: '美国', location: '美国 · 得克萨斯州 Childress',
  lat: 34.43, lon: -100.2, company: 'IREN', owner: 'IREN', operator: 'IREN',
  tenant: '微软（GPU 云服务客户）', metric: 'IT负载', unit: 'MW',
  funding: '微软五年约 97 亿美元服务合同约定预付 20%，未按期别确认到账。配套 GPU 融资截至 9 月末已到位 4.13 亿美元延迟提款贷款和 15.75 亿美元私募票据，另有未提款承诺。均为多期安排。',
  sources: [
    { title: 'IREN · 微软合同与预付条款', date: '2025-11-03', url: 'https://iren.com/resources/blog/iren-signs97-billion-agreement-with-microsoft-to-deploy-ai-cloud-infrastructure' },
    { title: 'IREN · 一期交付及各期 IT 负载', date: '2026-10-08', url: 'https://iren.com/resources/news/nvidia-exemplar-cloud-nvidia-gb300-nvl72-status' },
    { title: 'SEC · IREN 年报交付宽限条款', date: '2026-10-13', url: 'https://www.sec.gov/Archives/edgar/data/1878848/000114036126039453/ny20078226x3_ars.pdf#page=111' },
    { title: 'SEC · IREN 季度项目进度', date: '2026-11-05', url: 'https://www.sec.gov/Archives/edgar/data/1878848/000187884826000065/irenreportsq1-fy27result.htm' },
    { title: 'SEC · IREN 10-Q 融资注释', date: '2026-11-05', url: 'https://www.sec.gov/Archives/edgar/data/1878848/000187884826000066/iren-20260930.htm' },
  ],
};

export const projects = [
  { ...childress, id: 'iren-h1', phase: 'Horizon 1', value: 50, status: '已投运', year: 2026,
    window: '2026 年 8 月微软验收', notes: '仅计一期 IT 负载。园区电力还覆盖其他设施，不能全部归为 AI。' },
  { ...childress, id: 'iren-h234', phase: 'Horizon 2–4', value: 150, status: '建设中', year: 2027,
    window: '原定 2026 年四季度，交付宽限最晚至 2027 年二季度初',
    notes: '三期各 50 MW。11 月季报仍列为施工后期，未核到全部验收，按宽限窗口末端归入情景。' },
  ...america, ...international,
  {
    id: 'crusoe-abilene-ms', site: 'Abilene 微软园区', phase: '两栋设计合计',
    region: '美国', location: '美国 · 得克萨斯州 Abilene', lat: 32.45, lon: -99.73,
    company: 'Crusoe', owner: 'Crusoe（开发方）', operator: '未披露', tenant: '微软（服务对象）',
    metric: 'IT负载', unit: 'MW', value: 672, status: '建设中', year: null,
    window: '已启动场地准备，首栋预计 2027 年中通电，未核到两栋投运日',
    funding: '开发商未在该公告中列明贷款、股权出资或预付款。相邻的 Oracle 园区融资不在此分摊。',
    notes: '按两栋各 336 MW 关键 IT 负载计算。现场电厂 900 MW 不计入。通电后仍需部署及验收。',
    sources: [{ title: 'Crusoe · 微软新园区设计与施工', date: '2026-03-27', url: 'https://www.crusoe.ai/resources/newsroom/crusoe-announces-new-900-mw-ai-factory-campus-in-abilene-texas-to-support-microsoft-ai-infrastructure' }],
  },
  {
    id: 'sur-argentina', site: 'Stargate Argentina', phase: '意向上限',
    region: '其他', location: '阿根廷 · 选址未核定', lat: null, lon: null,
    company: 'Sur Energy', owner: 'Sur Energy（拟牵头开发）', operator: '未定', tenant: 'OpenAI（潜在承购方）',
    metric: '其他', unit: 'MW', value: 500, status: '已公告', year: null,
    window: '意向书未确定交付期',
    funding: '拟由 Sur Energy 组建财团并引入云基础设施开发商。未核到融资交割或约束性承购合同。',
    notes: '阿根廷政府披露的是至多 500 MW 的项目设想，未定义功率边界或分期。',
    sources: [
      { title: '阿根廷总统府 · 项目上限', date: '2025-10-10', url: 'https://www.argentina.gob.ar/node/482217' },
      { title: 'OpenAI · 意向书与参与方', date: '2025-10-14', url: 'https://openai.com/global-affairs/argentinas-ai-opportunity/' },
    ],
  },
];

export const snapshots = [2026, 2027, 2028];

// The first snapshot is a dated observation, not a year-end projection.
export function included(project, year) {
  if (project.status === '已投运') return true;
  return year > snapshots[0] && Number.isInteger(project.year) && project.year <= year;
}
