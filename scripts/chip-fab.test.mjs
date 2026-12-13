import test from 'node:test';
import assert from 'node:assert/strict';
import { stages } from '../src/reports/2026-12-chip-fab/catalog.js';
import { makeMachine } from '../src/reports/2026-12-chip-fab/machines.js';
import { makeProduct } from '../src/reports/2026-12-chip-fab/product.js';
import { supplies } from '../src/reports/2026-12-chip-fab/supply.js';
import { contextMarket, stageResearch, links } from '../src/reports/2026-12-chip-fab/researchData.js';
import { verifiedFinancials } from '../src/reports/2026-12-chip-fab/researchFinance.js';

test('每道工序都有五个可拆件、工件、市场参照与研究', () => {
  assert.equal(new Set(stages.map((s) => s.id)).size, 20);
  for (const stage of stages) {
    assert.equal(stageResearch[stage.id].length, 3);
    assert.equal(new Set(stage.parts.map((p) => p.name)).size, stage.parts.length);
    for (const part of stage.parts) {
      assert.ok(part.name && part.role && part.segment && Array.isArray(part.vendors));
      const scope = contextMarket(stage, part);
      for (const source of scope.sources) assert.ok(links[source], source);
      assert.ok(scope.periods.every(([, v]) => Number.isFinite(v)));
    }
    const model = makeMachine(stage.id);
    assert.equal(model.length, 5);
    for (const piece of [...model, makeProduct(stage.id)]) {
      assert.ok(piece.meshes.length && !piece.bounds.isEmpty(), stage.id);
      for (const { geometry } of piece.meshes) {
        assert.ok(geometry.attributes.position.array.every(Number.isFinite), stage.id);
        geometry.dispose();
      }
    }
  }
});
test('每条披露对应具体产品和厂商，公司财务附来源', () => {
  for (const r of supplies) {
    assert.ok(
      stages
        .find((s) => s.id === r.stage)
        ?.parts.find((p) => p.name === r.part)
        ?.vendors.includes(r.from),
      r.note,
    );
    assert.equal(new URL(r.url).protocol, 'https:');
  }
  for (const [company, f] of Object.entries(verifiedFinancials)) {
    assert.ok(f.sources?.length || f.sourceIds?.every((id) => links[id]), company);
    assert.ok(f.unit && f.rows.every(([period, sales]) => period && Number.isFinite(sales)), company);
  }
});

import { readFileSync } from 'node:fs';
import { financeFor } from '../src/reports/2026-12-chip-fab/finance.js';
test('公司实绩排除旧预测，未知公司不借用其他厂商财报', () => {
  const data = readFileSync(new URL('../public/data/company-financials.jsonl', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse);
  const names = new Set(stages.flatMap((s) => s.parts.flatMap((p) => p.vendors)));
  const companies = [...names].map((name) => financeFor(name, data)).filter(Boolean);
  assert.ok(companies.length >= 42);
  assert.ok(companies.every((f) => f.rows.every(([date]) => !date.endsWith('E'))));
  assert.equal(financeFor('unlisted-test', data), null);
  assert.equal(financeFor('ASML', data).unit, 'EUR mn');
});

import { sites, edges, route } from '../src/reports/2026-12-chip-fab/factoryData.js';
import { machines } from '../src/reports/2026-12-chip-fab/atlas.js';
test('园区主线连续，厂址与来源可追溯，示意连线单独标记', () => {
  const ids = new Set(sites.map((s) => s.id));
  assert.equal(ids.size, sites.length);
  for (const site of sites) {
    assert.ok(site.sources.length && site.processes.length && site.city && site.output && site.input);
    for (const s of site.sources) assert.equal(new URL(s.url).protocol, 'https:');
    for (const id of site.steps) assert.ok(stages.some((s) => s.id === id));
  }
  for (const e of edges) {
    assert.ok(ids.has(e.from) && ids.has(e.to) && ['site', 'company', 'process'].includes(e.level));
    assert.equal(new URL(e.url).protocol, 'https:');
  }
  assert.ok(edges.some((e) => e.level === 'process') && edges.some((e) => e.level === 'site'));
  for (let i = 1; i < route.length; i++)
    assert.ok(edges.some((e) => e.from === route[i - 1] && e.to === route[i]));
  assert.deepEqual(
    new Set(sites.filter((s) => route.includes(s.id)).flatMap((s) => s.steps)),
    new Set(stages.map((s) => s.id)),
  );
});
test('三种精拆均有 11 个独立模型，标注与稳定目录编号双向映射', () => {
  for (const id of ['lithography', 'etch', 'deposition']) {
    const stage = machines.find((s) => s.id === id);
    assert.equal(stage.meshes.length, 11);
    assert.equal(new Set(stage.order).size, stage.parts.length);
    assert.deepEqual(
      stage.order.slice(0, 11).map((i) => stage.parts[i]),
      stage.meshes,
    );
    assert.equal(new Set(stage.parts.map((p) => p.name)).size, stage.parts.length);
    const pieces = makeMachine(id, true);
    assert.equal(pieces.length, 11);
    for (const piece of pieces) {
      assert.ok(piece.meshes.length && !piece.bounds.isEmpty());
      for (const { geometry } of piece.meshes) {
        assert.ok(geometry.attributes.position.array.every(Number.isFinite));
        geometry.dispose();
      }
    }
  }
});
