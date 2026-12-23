import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  arrRace,
  chainReturns,
  eventMoves,
  followLag,
  insights,
  policyEvents,
} from '../src/reports/2026-12-ai-milestones/insights.js';
import { findings } from '../src/reports/2026-12-ai-milestones/findingsText.js';

const root = new URL('../src/reports/2026-12-ai-milestones/', import.meta.url);
const load = async (name) => JSON.parse(await readFile(new URL(name, root), 'utf8'));
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

const reading = (company, obs, value, extra = {}) => ({
  company, date: obs, periodStart: obs, periodEnd: obs, value, qualifier: '', kind: 'official', ...extra,
});

test('arrRace: crossover at the first observation where Anthropic leads; spans and future data ignored', () => {
  const arr = [
    reading('OpenAI', '2025-01-31', 10),
    reading('Anthropic', '2025-01-31', 2),
    // a full-year span must never count as a point reading
    { ...reading('Anthropic', '2025-12-31', 99), periodStart: '2025-01-01' },
    reading('OpenAI', '2025-06-30', 20, { kind: 'reported', qualifier: '>' }),
    reading('Anthropic', '2025-08-31', 25),
    reading('Anthropic', '2025-12-31', 40),
    // published after asOf: invisible
    reading('OpenAI', '2025-12-15', 90, { date: '2026-02-01' }),
  ];
  const race = arrRace(arr, '2026-01-15');
  assert.equal(race.crossover.date, '2025-08-31');
  assert.equal(race.crossover.anthropic.value, 25);
  assert.equal(race.crossover.openai.value, 20);
  assert.equal(race.latest.Anthropic.value, 40);
  assert.equal(race.latest.OpenAI.value, 20);
  assert.equal(race.leader, 'Anthropic');
  assert.equal(race.caveats.mixedKinds, true);
  assert.equal(race.caveats.qualified.length, 2); // the OpenAI ">20" is used twice (crossover + latest)
  // Growth: nearest reading to asOf-365 = 2025-01-15 -> 2025-01-31
  assert.equal(race.growth.Anthropic.start.obs, '2025-01-31');
  near(race.growth.Anthropic.multiple, 20);
  near(race.growth.OpenAI.multiple, 2);
  // Replay before the crossover
  const early = arrRace(arr, '2025-07-01');
  assert.equal(early.crossover, null);
  assert.equal(early.leader, 'OpenAI');
});

test('chainReturns: multiples from base, listing flagged, sorted, asOf respected', () => {
  const returns = {
    A: { data: [['2022-11-30', 1, 1, 1, 100], ['2023-01-03', 1, 1, 1, 150], ['2024-01-02', 1, 1, 1, 300]] },
    B: { data: [['2023-01-03', 1, 1, 1, 100], ['2024-01-02', 1, 1, 1, 500]] },
    IGV: { data: [['2022-11-30', 1, 1, 1, 100], ['2024-01-02', 1, 1, 1, 120]] },
  };
  const all = chainReturns(returns, '2024-06-30');
  assert.deepEqual(all.map((r) => r.symbol), ['B', 'A', 'IGV']);
  near(all[0].multiple, 5);
  assert.equal(all[0].sinceListing, true);
  assert.equal(all[1].sinceListing, false);
  assert.equal(all[2].group, '软件');
  const early = chainReturns(returns, '2023-06-30');
  assert.deepEqual(early.map((r) => [r.symbol, r.multiple]), [['A', 1.5]]);
});

test('eventMoves: prior close to the 5th session from the event date; holidays, pending, policy', () => {
  // Trading days Mon 2025-01-13 .. ; 2025-01-20 is a market holiday (absent)
  const dates = ['2025-01-13', '2025-01-14', '2025-01-15', '2025-01-16', '2025-01-17', '2025-01-21', '2025-01-22', '2025-01-23', '2025-01-24', '2025-01-27'];
  const closes = [100, 101, 102, 103, 100, 101, 102, 103, 104, 90];
  const returns = { SOX: { data: dates.map((d, i) => [d, 1, 1, 1, closes[i]]) } };
  const events = [
    { id: 'holiday', date: '2025-01-20', region: 'CN' }, // base 01-17 (100) -> 5th session 01-27 (90)
    { id: 'trading', date: '2025-01-14', region: 'US' }, // base 01-13 (100) -> 01-21 (101)
    { id: 'first', date: '2025-01-13', region: 'US' }, // no prior close
    { id: 'late', date: '2025-01-24', region: 'US' }, // fewer than 5 sessions left
    { id: 'policy', date: '2025-01-15', region: 'US', policy: true }, // 01-14 (101) -> 01-22 (102)
  ];
  const result = eventMoves(events, returns, '2025-12-31');
  const by = Object.fromEntries(result.moves.map((m) => [m.event.id, m]));
  near(by.holiday.move, -0.1);
  assert.equal(by.holiday.base.date, '2025-01-17');
  assert.equal(by.holiday.end.date, '2025-01-27');
  near(by.trading.move, 0.01);
  assert.equal(by.trading.end.date, '2025-01-21');
  near(by.policy.move, 102 / 101 - 1);
  assert.deepEqual(result.noBase.map((e) => e.id), ['first']);
  assert.deepEqual(result.pending.map((e) => e.id), ['late']);
  assert.equal(result.capability.n, 2);
  near(result.capability.median, (-0.1 + 0.01) / 2);
  near(result.capability.shareAbove, 0.5);
  assert.equal(result.capability.top[0].event.id, 'holiday');
  assert.equal(result.policy.n, 1);
  // asOf cuts the window: the holiday event becomes pending
  assert.deepEqual(eventMoves(events, returns, '2025-01-24').pending.map((e) => e.id).sort(), ['holiday', 'late']);
});

test('followLag: only explicit pairs', () => {
  const us = [{ id: 'a', date: '2024-09-12' }, { id: 'x', date: '2023-01-01' }];
  const cn = [{ id: 'b', date: '2025-01-20' }];
  assert.deepEqual(followLag(us, cn, [{ label: 'L', leader: 'a', follower: 'b' }]).map((p) => p.days), [130]);
  assert.deepEqual(followLag(us, cn, [{ label: 'L', leader: 'a', follower: 'b' }], '2024-12-31'), []);
});

test('policyEvents maps the policy schema onto the event shape', () => {
  const [p] = policyEvents([{ id: 'p', date: '2025-01-13', region: 'US', actor: 'BIS', kind: 'export_control', title: 'T', summary: 'S', effect: 'E' }]);
  assert.equal(p.policy, true);
  assert.equal(p.lane, 'POLICY');
  assert.equal(p.type, '出口管制');
  assert.equal(p.company, 'BIS');
});

test('sanity run on the page data (asOf 2026-12-22)', async () => {
  const [us, cn, arr, returns, policy] = await Promise.all(['us.json', 'cn.json', 'arr.json', 'historical-returns.json', 'policy.json'].map(load));
  const i = insights({ us, cn, arr, returns, policy }, '2026-12-22');
  assert.equal(i.race.crossover.date, '2026-04-06');
  assert.equal(i.race.crossover.anthropic.value, 30);
  assert.equal(i.race.crossover.openai.value, 25);
  assert.equal(i.race.latest.Anthropic.value, 81);
  assert.equal(i.race.latest.OpenAI.value, 50);
  assert.ok(i.race.growth.Anthropic.multiple > i.race.growth.OpenAI.multiple);
  assert.equal(i.chain.length, 9);
  assert.equal(i.chain.find((r) => r.symbol === 'SNDK').sinceListing, true);
  assert.ok(i.chain.filter((r) => r.symbol !== 'SNDK').every((r) => r.start.date === '2022-11-30'));
  const full = i.chain.filter((r) => !r.sinceListing);
  assert.equal(full[0].symbol, 'MU');
  assert.equal(full.at(-1).symbol, 'IGV');
  assert.equal(i.impact.moves.length + i.impact.pending.length + i.impact.noBase.length, us.length + cn.length + policy.length);
  assert.deepEqual(i.follow.map((f) => f.days), [130]);
  const cards = findings(i);
  assert.equal(cards.length, 4);
  for (const card of cards) assert.ok(!/NaN|undefined|null/.test(card.text + card.value + (card.delta || '')), card.key);
});
