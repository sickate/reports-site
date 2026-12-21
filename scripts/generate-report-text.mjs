import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { reports } from '../src/reports/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'public');
const out = path.join(publicRoot, 'report-text');
await mkdir(out, { recursive: true });
const decode = (s) => s.replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n)))
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function textFromHtml(html) {
  return decode(html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<\/(?:p|div|section|article|h[1-6]|tr|li|pre|header)>/gi, '\n')
    .replace(/<(?:br|hr)\b[^>]*>/gi, '\n').replace(/<\/(?:td|th)>/gi, ' | ')
    .replace(/<[^>]*>/g, '')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n/g, '\n\n').trim();
}
const isInside = (base, p) => p.startsWith(base + path.sep);
async function walk(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(p)); else result.push(p);
  }
  return result;
}
const publicFiles = (await walk(publicRoot)).filter(p => !p.startsWith(out + '/') && !p.includes('/legacy/') && (/\.(jsonl?|geojson|csv|tsv|md|txt|html)$/.test(p) || (p.includes('/research-topics/') && /\/(?:data|content)[^/]*\.js$|\/data\/.*\.js$/.test(p))));
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const catalog = [];
try {
  for (const report of reports) {
    const reportDir = path.join(root, 'src/reports', report.slug);
    const seen = new Set();
    const authoredData = new Set();
    const linkedFiles = new Set();
    async function visit(file) {
      if (seen.has(file) || !isInside(root, file)) return;
      seen.add(file);
      let source;
      try { source = await readFile(file, 'utf8'); } catch { return; }
      if (/\.(js|json|md|csv|tsv)$/.test(file) && file !== path.join(root, 'src/reports/index.js') && !(report.slug === '2026-12-ai-milestones' && path.basename(file) === 'marketMath.js')) authoredData.add(file);
      for (const m of source.matchAll(/(?:from\s*|import\s*\(|import\s*)['"](\.[^'"]+)['"]/g)) {
        const base = path.resolve(path.dirname(file), m[1]);
        for (const suffix of ['', '.js', '.jsx', '/index.js', '/index.jsx']) {
          try { if ((await stat(base + suffix)).isFile()) { await visit(base + suffix); break; } } catch { /* Try next extension. */ }
        }
      }
      for (const m of source.matchAll(/['"`](\/(?:data|research-topics|researches)\/[^'"`?#\s]+)['"`]/g)) {
        const target = path.resolve(publicRoot, '.' + m[1]);
        if (!isInside(publicRoot, target)) continue;
        linkedFiles.add(target);
        if (target.endsWith('.html')) {
          try {
            const html = await readFile(target, 'utf8');
            for (const match of html.matchAll(/(?:src|href)=["'](\.[^"']+)["']/g)) await visit(path.resolve(path.dirname(target), match[1]));
          } catch { /* Missing assets are reported through coverage. */ }
        }
      }
    }
    await visit(path.join(reportDir, 'index.jsx'));
    const topic = report.slug.replace(/^\d{4}-\d{2}-/, '');
    let assets = publicFiles.filter(file => linkedFiles.has(file) || file.includes('/' + topic + '/') || path.basename(file).startsWith(topic) || (topic === 'model-lab-network' && file.endsWith('/model-lab-world.geojson')));
    if (topic.includes('metals')) assets.push(...publicFiles.filter(file => /\/metals-(prices|daily)\.json$/.test(file)));
    let body = '';
    let coverage = 'rendered-initial-view-and-existing-data';
    let failure = null;
    if (report.slug === '2026-12-compute-atlas') {
      const { projects, snapshots, included } = await vite.ssrLoadModule('/src/reports/' + report.slug + '/data.js');
      const research = await vite.ssrLoadModule('/src/reports/' + report.slug + '/Research.jsx');
      coverage = 'project-stages-and-research';
      const sections = ['北京时间 2026 年 12 月 17 日公开样本。只汇总明确披露的 IT 负载。未来情景假设已投运设施持续运营，按期交付。'];
      for (const year of snapshots) {
        const rows = projects.filter(p => included(p, year));
        const it = rows.filter(p => p.metric === 'IT负载' && p.unit === 'MW' && Number.isFinite(p.value));
        sections.push((year === snapshots[0] ? '今日' : year + ' 年末') + ' · ' + rows.length + ' 条记录，' + it.length + ' 条可比，合计 ' + it.reduce((sum, p) => sum + p.value, 0) + ' MW');
      }
      for (const p of projects) {
        sections.push('## ' + p.site + ' · ' + p.phase,
          [p.location, p.status, p.metric, p.value == null ? '未披露' : p.value + ' ' + p.unit, p.window].join(' · '),
          '业主或开发方 ' + p.owner + ' · 运营方 ' + p.operator + ' · 客户 ' + p.tenant,
          p.funding, p.notes, p.sources.map(s => '[' + s.title + ' · ' + s.date + '](' + s.url + ')').join(' · '));
      }
      sections.push(textFromHtml(renderToStaticMarkup(React.createElement(research.default))));
      body = sections.join('\n\n');
    } else if (report.slug === '2026-12-chip-fab') {
      const load = file => vite.ssrLoadModule('/src/reports/' + report.slug + '/' + file);
      const { catalogSources } = await load('catalog.js');
      const { machines: stages } = await load('atlas.js');
      const { precisionSources } = await load('precision.js');
      const { sites, edges, route } = await load('factoryData.js');
      const { stageResearch, links, publishedMarkets } = await load('researchData.js');
      const { supplies } = await load('supply.js');
      const { verifiedFinancials } = await load('researchFinance.js');
      coverage = 'process-catalog-and-research';
      const sections = ['厂商按产品领域列举，客户、供货与合作关系仅以具体披露为准。工序会循环，模型为原理示意。'];
      const { topics, grades, topicById } = await load('capabilities.js');
      const { siteTopics, stageTopics } = await load('capabilityData.js');
      const compare = ids => ids.map(id => topicById[id].label + '（' + grades[topicById[id].grade][0] + '）').join('、');
      sections.push('## 国产能力对照', '2026 年 11 月专题的定性判断，补充公开披露。比较同类工艺，不代表海外厂区使用国产设备，也不代表市占率。');
      for (const t of topics) {
        sections.push('### ' + t.group + ' · ' + t.label + ' · ' + grades[t.grade][0],
          '国内进展：' + t.cn, '国际参照：' + t.world, '待验证：' + (t.proof?.limit || t.why), '相关企业与机构：' + t.players);
        if (t.proof) sections.push(t.proof.fact + ' [' + t.proof.title + '](' + t.proof.url + ')');
        sections.push(t.sources.map(([label,url]) => '[' + label + '](' + url + ')').join(' · '));
      }
      const siteName = id => sites.find(s => s.id === id).short;
      sections.push('## 工厂全景', '工艺示例，非同一批货物的物流记录。' + route.map(siteName).join(' → '));
      for (const s of sites) {
        sections.push('### ' + s.name + ' · ' + s.city, s.input + ' → ' + s.output, ...s.processes, compare(siteTopics[s.id]));
        sections.push(s.sources.map(r => '[' + r.title + '](' + r.url + ')').join(' · '));
      }
      sections.push('## 厂际关系、公司披露与工艺示意');
      for (const e of edges) {
        const level = {site: '厂址披露', company: '公司披露', process: '工艺示意'}[e.level];
        sections.push('[' + siteName(e.from) + ' → ' + siteName(e.to) + '](' + e.url + ') · ' + level + ' · ' + e.label + '。' + e.note);
      }
      for (const stage of stages) {
        sections.push('## ' + stage.name + ' · ' + stage.machine, stage.description, '产出 · ' + stage.output, compare(stageTopics[stage.id]));
        sections.push(stage.parts.map(p => '- **' + p.name + '**（' + p.segment + '）' + p.role + (p.vendors.length ? ' ' + p.vendors.join('、') : '')).join('\n'));
        sections.push(...stageResearch[stage.id]);
        for (const r of supplies.filter(r => r.stage === stage.id)) {
          sections.push('[' + r.part + ' · ' + r.from + ' / ' + r.to + '](' + r.url + ') ' + r.note);
        }
      }
      const { categories, companies, transactions, aralTheme, asOf } = await load('domestic.js');
      sections.push('## 国产链 · ' + asOf, '[Aral 制造与芯片产品主题](' + aralTheme + ')。同一公司可参与多个环节，分类不代表供货。');
      for (const c of categories) {
        sections.push('### ' + c.name, c.intro, c.symbols.map(id => companies[id].name).join('、'));
      }
      sections.push('## 国产公司与财务实绩', '来源为 Aral 收录的上市公司定期报告。各列为期间、营业收入（元）、归母净利润（元）、毛利率（小数）、记录日期。Q3 表示前三季度累计。');
      for (const c of Object.values(companies)) {
        sections.push('### [' + c.name + ' · ' + c.symbol + '](' + c.url + ')', c.product, c.description, c.watch, c.rows.map(row => row.join(' | ')).join('\n'));
      }
      sections.push('## 国产公司披露的历史关系');
      for (const [from, to, kind, note, url] of transactions) {
        sections.push('[' + companies[from].name + ' → ' + companies[to].name + '](' + url + ') · ' + kind + '。' + note);
      }
      sections.push('## 细分市场（十亿美元）');
      for (const [name, m] of Object.entries(publishedMarkets)) {
        sections.push(name + ' · ' + m.label + ' · ' + m.periods.map(p => p.join(' ')).join(' / ') + '。' + m.detail);
      }
      sections.push('## 公司实绩（报告期、营收、净利润、毛利率 %）');
      for (const [name, f] of Object.entries(verifiedFinancials)) {
        sections.push(name + ' · ' + f.unit + '\n' + f.rows.map(r => r.join(' | ')).join('\n'), f.note || '');
        for (const [title, url] of f.sources || []) sections.push('[' + title + '](' + url + ')');
      }
      sections.push('## 来源');
      for (const [label, url] of [...Object.values(links), ...[...catalogSources, ...precisionSources].map(s => [s.name, s.url])]) {
        sections.push('[' + label + '](' + url + ')');
      }
      body = sections.join('\n\n');
    } else if (report.slug === '2026-10-model-lab-network') {
      body = await readFile(path.join(publicRoot, 'research-topics/model-lab-network/research.md'), 'utf8');
      body = await readFile(path.join(publicRoot, 'research-topics/model-lab-network/openai-research.md'), 'utf8') + '\n\n' + body;
      const { labs, formatShare, kindLabels, ownershipTitle, readingNote } = await vite.ssrLoadModule(
        '/src/reports/2026-10-model-lab-network/ownership-data.js'
      );
      const ownership = ['## ' + ownershipTitle, readingNote];
      for (const lab of labs) {
        ownership.push('### ' + lab.name, lab.summary);
        for (const group of lab.groups) {
          ownership.push('#### ' + group.title + ' · As of ' + group.asOf, group.basis);
          ownership.push(group.rows.map(row => {
            const links = row.sourceIds.map(id => {
              const source = lab.sources.find(item => item.id === id);
              return `[${source.title} · ${source.date}](${source.url})`;
            });
            return `- **${row.holder}** · ${kindLabels[row.kind]} · ${formatShare(row)}. ${row.note} ${links.join(' · ')}`;
          }).join('\n'));
        }
      }
      body = ownership.join('\n\n') + '\n\n' + body;
      const data = JSON.parse(await readFile(path.join(publicRoot, 'data/model-lab-network.json'), 'utf8'));
      body += '\n\n## Existing network and integration policy\n\n' + Object.entries(data.meta).map(([k,v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('\n');
      body += '\n\nThe supplied draft’s SpaceX assessment is limited to its own search scope. Existing official Anthropic–SpaceX evidence is preserved separately in the network.\n';
      for (const key of ['entities', 'relations', 'sites', 'sources']) body += `\n\n## ${key}\n\n` + data[key].map(row => JSON.stringify(row)).join('\n\n');
      // Curated spheres-of-influence / cap-table data rendered on the page (src/reports/<slug>/data/).
      const curated = await vite.ssrLoadModule('/src/reports/2026-10-model-lab-network/data/index.js');
      let head = '# Curated data: spheres of influence, cap tables, compute (as of ' + curated.AS_OF + ')\n\n';
      head += 'Source module: src/reports/2026-10-model-lab-network/data/. Grades: ' + Object.entries(curated.GRADES).map(([k, g]) => `${k} = ${g.long}`).join('; ') + '.\n\n';
      head += '## Caveats\n\n' + curated.CAVEATS.map(c => '- ' + c).join('\n');
      const section = (title, value) => `\n\n## ${title}\n\n\`\`\`json\n${JSON.stringify(value, null, 1)}\n\`\`\`\n`;
      head += section('Labs: valuations, cap tables, funding rounds, governance', curated.LABS);
      head += section('Other labs', curated.SMALL_LABS);
      head += section('Stakes (investor → investee)', curated.STAKES);
      head += section('Power notes', curated.POWER_NOTES);
      head += section('Compute commitments (buyer → supplier)', curated.COMPUTE);
      head += section('Compute total notes', curated.COMPUTE_TOTAL_NOTES);
      head += section('Sources', curated.collectSources().map(s => ({ url: s.url, label: s.label, dates: s.dates, figures: s.uses.length })));
      body = head + '\n\n# Research appendix and legacy network data\n\n' + body;
      coverage = 'complete-research-and-network-data';
    } else {
      try {
        const module = await vite.ssrLoadModule('/src/reports/' + report.slug + '/index.jsx');
        body = textFromHtml(renderToStaticMarkup(React.createElement(StaticRouter, { location: '/reports/' + report.slug }, React.createElement(module.default))));
      } catch (error) {
        failure = 'Initial view could not be rendered at build time; existing authored data is supplied.';
        coverage = 'existing-authored-data';
        console.error(`[report-text] ${report.slug}: ${error.message.split('\n')[0]}`);
      }
      for (const file of linkedFiles) if (file.endsWith('.html')) {
        try { body += '\n\n## Embedded report\n\n' + textFromHtml(await readFile(file, 'utf8')); } catch { /* No authored HTML. */ }
      }
      // Keep existing data modules intact rather than reconstructing other reports.
      for (const file of authoredData) {
        body += '\n\n## Existing authored data: ' + path.relative(root, file) + '\n\n```\n' + await readFile(file, 'utf8') + '\n```\n';
      }
    }
    assets = [...new Set(assets)].sort();
    if (await readFile(path.join(publicRoot, 'data/company-financials.jsonl'), 'utf8').then(text => text.includes(report.slug))) assets.push(path.join(publicRoot, 'data/company-financials.jsonl'));
    assets = [...new Set(assets)].sort();
    const dataPaths = assets.map(file => '/' + path.relative(publicRoot, file));
    const rawText = `# ${report.title}\n\nReport: https://reports.instap.net/reports/${report.slug}\nDate: ${report.date}\nCoverage: ${coverage}\n\n${report.description}\n\n${failure || ''}\n\n${body}\n\n## Existing data files\n\n${dataPaths.map(p => `- https://reports.instap.net${p}`).join('\n')}\n`;
    const text = report.slug === '2026-12-ai-milestones' ? rawText.replace(/[ \t]+$/gm, '').replace(/\n*$/, '\n') : rawText;
    await writeFile(path.join(out, report.slug + '.md'), text);
    catalog.push({ slug: report.slug, title: report.title, description: report.description, date: report.date, tags: report.tags, category: report.category, url: `https://reports.instap.net/reports/${report.slug}`, textPath: `/report-text/${report.slug}.md`, coverage, dataPaths, textLength: text.length });
  }
  await writeFile(path.join(out, 'index.json'), JSON.stringify({ schemaVersion: 1, reports: catalog }, null, 2) + '\n');
  console.log(`Generated text exports for ${catalog.length} reports.`);
} finally { await vite.close(); }
