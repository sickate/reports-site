import test from 'node:test';
import assert from 'node:assert/strict';
import { projects, snapshots, included } from '../src/reports/2026-12-compute-atlas/data.js';

const asOf = '2026-12-17';
const sourceDatePattern = /^\d{4}-\d{2}-\d{2}$/;

test('snapshot years and inclusion scenarios stay explicit', () => {
  assert.deepEqual(snapshots, [2026, 2027, 2028]);

  for (const project of projects) {
    const operational = project.status === '已投运';
    assert.equal(included(project, 2026), operational, `${project.id}: 2026 is the live snapshot`);
    assert.equal(included(project, 2027), operational || (Number.isInteger(project.year) && project.year <= 2027), `${project.id}: 2027 scenario`);
    assert.equal(included(project, 2028), operational || (Number.isInteger(project.year) && project.year <= 2028), `${project.id}: 2028 scenario`);
  }
});

test('project identities and stages are deduplicated', () => {
  const ids = projects.map(project => project.id);
  const stages = projects.map(project => `${project.site}\u0000${project.phase}`);
  assert.ok(ids.every(Boolean), 'every project has an id');
  assert.equal(new Set(ids).size, ids.length, 'project ids are unique');
  assert.equal(new Set(stages).size, stages.length, 'site + phase stages are unique');
});

test('project metadata is complete and nullable fields are limited to documented cases', () => {
  for (const project of projects) {
    for (const key of ['site', 'phase', 'region', 'location', 'company', 'owner', 'operator', 'tenant', 'metric', 'unit', 'status', 'window', 'funding', 'notes']) {
      assert.equal(typeof project[key], 'string', `${project.id}: ${key} is present`);
      assert.ok(project[key].trim(), `${project.id}: ${key} is not blank`);
    }
    assert.ok(project.value === null || (Number.isFinite(project.value) && project.value > 0), `${project.id}: positive reported value or unknown capacity`);
    assert.ok(project.year === null || (Number.isInteger(project.year) && project.year >= 2025), `${project.id}: year is a year or null`);

    const unknownLocation = /未核定|未选址|仅披露州级位置/.test(project.location);
    if (project.lat === null || project.lon === null) {
      assert.equal(project.lat, null, `${project.id}: latitude is null with unknown location`);
      assert.equal(project.lon, null, `${project.id}: longitude is null with unknown location`);
      assert.ok(unknownLocation, `${project.id}: null coordinates require an explicitly unknown location`);
    } else {
      assert.ok(Number.isFinite(project.lat) && project.lat >= -90 && project.lat <= 90, `${project.id}: valid latitude`);
      assert.ok(Number.isFinite(project.lon) && project.lon >= -180 && project.lon <= 180, `${project.id}: valid longitude`);
    }

    assert.ok(Array.isArray(project.sources) && project.sources.length > 0, `${project.id}: at least one source`);
  }

  const signedWithoutCompletionYear = projects.filter(project => project.status === '已签约' && project.year === null);
  assert.ok(signedWithoutCompletionYear.length > 0, 'signed projects may lack a full completion year');
  for (const project of signedWithoutCompletionYear) {
    assert.equal(included(project, 2027), false, `${project.id}: no assumed inclusion without a dated year`);
    assert.equal(included(project, 2028), false, `${project.id}: no assumed inclusion without a dated year`);
  }
});

test('every source has a valid, non-future publication date and a URL', () => {
  for (const project of projects) {
    for (const source of project.sources) {
      assert.match(source.date, sourceDatePattern, `${project.id}: ISO source date`);
      const parsed = new Date(`${source.date}T00:00:00Z`);
      assert.equal(parsed.toISOString().slice(0, 10), source.date, `${project.id}: calendar-valid source date`);
      assert.ok(source.date <= asOf, `${project.id}: source date is no later than ${asOf}`);
      assert.equal(typeof source.title, 'string');
      assert.ok(source.title.trim());
      assert.match(source.url, /^https?:\/\//, `${project.id}: source URL`);
    }
  }
});

test('dated IT capacity excludes undated plans, other metrics and undisclosed phase sizes', () => {
  const summaries = snapshots.map(year => {
    const active = projects.filter(project => included(project, year));
    const it = active.filter(p => p.metric === 'IT负载' && p.unit === 'MW' && Number.isFinite(p.value));
    return [active.length, it.length, it.reduce((sum, p) => sum + p.value, 0)];
  });
  assert.deepEqual(summaries, [[14, 10, 958], [24, 19, 2010], [30, 24, 2912]]);
});
