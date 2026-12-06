import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const ids = ['openai', 'anthropic', 'deepmind', 'meta', 'xai', 'mistral'];
const kindLabels = new Map([
  ['equity', 'Equity interest'], ['votes', 'Voting power'], ['participation', 'Financing participation'],
  ['control', 'Governance or control'], ['undisclosed', 'Undisclosed holding'], ['public-float', 'Public float'],
  ['employees', 'Employee interest'], ['mixed', 'Combined holder group'],
]);
const dataDir = new URL('../../src/reports/2026-10-model-lab-network/ownership/', import.meta.url);
const labs = await Promise.all(ids.map(async id => JSON.parse(await readFile(new URL(id + '.json', dataDir), 'utf8'))));
const generatedMarkdown = await readFile(new URL('../../public/report-text/2026-10-model-lab-network.md', import.meta.url), 'utf8');
const rowsOf = lab => lab.groups.flatMap(group => group.rows);
const group = (lab, title) => {
  const found = lab.groups.find(item => item.title === title);
  assert.ok(found, `${lab.id}: missing group “${title}”`);
  return found;
};
const row = (lab, holder, groupTitle) => {
  const rows = groupTitle ? group(lab, groupTitle).rows : rowsOf(lab);
  const found = rows.find(item => item.holder === holder);
  assert.ok(found, `${lab.id}: missing holder “${holder}”${groupTitle ? ` in “${groupTitle}”` : ''}`);
  return found;
};

test('all six labs have internally consistent, dated, source-linked ownership records', () => {
  assert.deepEqual(labs.map(lab => lab.id), ids);
  for (const lab of labs) {
    assert.ok(lab.name);
    assert.ok(lab.groups.length > 0);
    assert.ok(lab.sources.length > 0);
    const sourceIds = new Set();
    const sourceDates = new Set();
    for (const source of lab.sources) {
      assert.ok(source.id && !sourceIds.has(source.id), `${lab.id}: duplicate or missing source id ${source.id}`);
      sourceIds.add(source.id);
      assert.match(source.url, /^https:\/\//, `${lab.id}: non-HTTPS source ${source.url}`);
      assert.ok(new URL(source.url), `${lab.id}: invalid URL ${source.url}`);
      assert.match(source.date, /^\d{4}-\d{2}-\d{2}$/);
      sourceDates.add(source.date);
    }
    assert.ok(sourceDates.size > 1, `${lab.id}: source dates are not distinct`);
    const groupTitles = new Set();
    const groupDates = new Set();
    for (const snapshot of lab.groups) {
      assert.ok(snapshot.title && !groupTitles.has(snapshot.title), `${lab.id}: duplicate/missing group title`);
      groupTitles.add(snapshot.title);
      assert.ok(snapshot.basis, `${lab.id}/${snapshot.title}: missing basis`);
      assert.match(snapshot.asOf, /^\d{4}-\d{2}-\d{2}$/);
      groupDates.add(snapshot.asOf);
      assert.ok(snapshot.rows.length > 0);
      const holders = new Set();
      for (const item of snapshot.rows) {
        assert.ok(item.holder && !holders.has(item.holder), `${lab.id}: duplicate/missing holder ${item.holder}`);
        holders.add(item.holder);
        assert.ok(kindLabels.has(item.kind), `${lab.id}/${item.holder}: unrecognized kind ${item.kind}`);
        assert.ok(item.note, `${lab.id}/${item.holder}: missing note`);
        assert.ok(item.value === null || (Number.isFinite(item.value) && item.value >= 0 && item.value <= 100), `${lab.id}/${item.holder}: invalid percentage ${item.value}`);
        if (item.qualifier !== undefined) {
          assert.ok(['about', 'less than', 'more than'].includes(item.qualifier), `${lab.id}/${item.holder}: invalid qualifier`);
          assert.notEqual(item.value, null, `${lab.id}/${item.holder}: qualifier without a percentage`);
        }
        assert.ok(Array.isArray(item.sourceIds) && item.sourceIds.length > 0, `${lab.id}/${item.holder}: no cited source`);
        for (const sourceId of item.sourceIds) assert.ok(sourceIds.has(sourceId), `${lab.id}/${item.holder}: unknown source id ${sourceId}`);
      }
    }
    assert.ok(groupDates.size > 1, `${lab.id}: snapshot dates are not distinct`);
  }
});

test('OpenAI retains the historical mixed recap table and later, differently based stakes', () => {
  const recap = group(labs[0], 'October 2025 recapitalization');
  assert.equal(recap.asOf, '2025-10-28');
  assert.deepEqual(recap.rows.map(item => [item.value, item.kind]), [[26, 'equity'], [27, 'equity'], [47, 'mixed']]);
  assert.equal(row(labs[0], 'Microsoft', "Microsoft's September 2026 filing").value, 24);
  assert.equal(row(labs[0], 'SoftBank Group via SoftBank Vision Fund 2', 'SoftBank Group after the October 2026 investment').value, 13);
});

test('Anthropic separates vote control, pre and post offering bases, and full option exercise', () => {
  assert.equal(row(labs[1], 'Anthropic Founders, LLC', 'Governance at the IPO close').value, 50.1);
  const base = group(labs[1], 'Strategic holders’ share of all capital stock after the base offering');
  assert.match(base.basis, /13,219,642,276/);
  assert.match(base.basis, /before exercise of the 147 million-share option/i);
  assert.match(base.basis, /full exercise/i);
  assert.equal(row(labs[1], 'Amazon.com, Inc. and affiliates', base.title).value, 14.6);
  assert.equal(row(labs[1], 'Google LLC', base.title).value, 13.4);
  const pre = group(labs[1], 'Pre-offering Class A beneficial ownership');
  const post = group(labs[1], 'Post-offering Class A beneficial ownership in the base case');
  assert.match(pre.basis, /6,626,752,642/);
  assert.match(post.basis, /7,583,103,996/);
  assert.match(row(labs[1], 'Dario Amodei', pre.title).note, /240,637,980/);
  assert.match(row(labs[1], 'Dario Amodei', post.title).note, /237,259,602/);
});

test('Google DeepMind and Meta disclosures keep parent control and distinct economic/voting figures', () => {
  assert.equal(row(labs[2], 'Alphabet Inc. / Google', 'Google DeepMind and Gemini').kind, 'control');
  assert.equal(row(labs[2], 'Larry Page', 'Alphabet voting power').value, 27.4);
  assert.equal(row(labs[2], 'Sergey Brin', 'Alphabet voting power').value, 25.3);
  assert.equal(row(labs[3], 'Meta Platforms, Inc.', 'Meta’s model organization').kind, 'control');
  assert.equal(row(labs[3], 'Mark Zuckerberg', 'Meta Platforms voting power').value, 60.6);
  assert.equal(row(labs[3], 'Mark Zuckerberg', 'Meta Platforms economic interest').value, 13.4);
});

test('Mistral preserves historical ASML stake, reported bounds, and undisclosed later amounts', () => {
  assert.equal(row(labs[5], 'ASML', "ASML's disclosed 2025 stake").value, 11.1);
  assert.equal(row(labs[5], 'Founders and employees', 'Founders and employees after Series D').qualifier, 'more than');
  assert.equal(row(labs[5], 'Venture capital firms', 'Venture capital before Series D').qualifier, 'less than');
  assert.equal(row(labs[5], 'Samsung Electronics', 'September 2026 Series D').value, null);
  assert.equal(row(labs[5], 'ASML', 'September 2026 Series D').value, null);
  assert.match(row(labs[5], 'T.Capital Tech Fund', "T.Capital's Series D investment disclosure").note, /€100 million.*no ownership percentage/i);
});

test('xAI ownership is held through SpaceX while historical xAI voting and financing stay separate', () => {
  const acquisition = group(labs[4], 'SpaceX acquisition of the xAI holding company');
  const directStake = row(labs[4], 'Space Exploration Technologies Corp.', acquisition.title);
  assert.equal(acquisition.asOf, '2026-02-02');
  assert.equal(directStake.kind, 'equity');
  assert.equal(directStake.value, 100);
  assert.deepEqual(directStake.sourceIds, ['spacex-424b4', 'spacex-q3-10q']);
  for (const sourceId of directStake.sourceIds) {
    const cited = labs[4].sources.find(source => source.id === sourceId);
    assert.equal(new URL(cited.url).hostname, 'www.sec.gov');
  }
  assert.match(directStake.note, /X\.AI Holdings Corp\. as a wholly owned subsidiary/);
  assert.match(directStake.note, /full ownership of X\.AI Corp\. and X Holdings Corp\./);
  const historical = row(labs[4], 'Elon Musk', 'Founder voting interest before the SpaceX acquisition');
  assert.equal(historical.value, 50);
  assert.equal(historical.qualifier, 'more than');
  assert.equal(row(labs[4], 'Baron Capital Group', 'Disclosed pre-acquisition Series E participation').value, null);
  assert.match(group(labs[4], 'Tesla investment settlement').basis, /issued by SpaceX/);
});

test('generated report Markdown faithfully renders every ownership group, row, percentage, and source URL', () => {
  assert.match(generatedMarkdown, /^## Model lab ownership and voting rights/m);
  for (const lab of labs) {
    assert.ok(generatedMarkdown.includes(`### ${lab.name}`), `${lab.id}: missing lab heading`);
    for (const snapshot of lab.groups) {
      const heading = `#### ${snapshot.title} · As of ${snapshot.asOf}`;
      const headingAt = generatedMarkdown.indexOf(heading);
      assert.notEqual(headingAt, -1, `${lab.id}: missing group title/date`);
      const nextHeading = generatedMarkdown.slice(headingAt + heading.length).search(/^#{3,4} /m);
      const snapshotMarkdown = generatedMarkdown.slice(headingAt, nextHeading < 0 ? undefined : headingAt + heading.length + nextHeading);
      assert.ok(snapshotMarkdown.includes(snapshot.basis), `${lab.id}/${snapshot.title}: missing basis`);
      for (const item of snapshot.rows) {
        const rowLine = snapshotMarkdown.split('\n').find(line => line.startsWith(`- **${item.holder}**`));
        assert.ok(rowLine, `${lab.id}/${item.holder}: missing rendered row`);
        assert.ok(rowLine.includes(kindLabels.get(item.kind)), `${lab.id}/${item.holder}: rendered row has wrong/missing kind`);
        const pct = item.value !== null ? `${item.qualifier ? item.qualifier + ' ' : ''}${item.value}%`
          : item.kind === 'control' ? 'See terms'
            : item.kind === 'participation' ? 'Participation only' : 'Share unverified';
        assert.ok(rowLine.includes(`· ${pct}.`), `${lab.id}/${item.holder}: missing rendered percentage/status ${pct}`);
        assert.ok(rowLine.includes(item.note), `${lab.id}/${item.holder}: missing row note`);
        for (const sourceId of item.sourceIds) {
          const source = lab.sources.find(candidate => candidate.id === sourceId);
          assert.ok(rowLine.includes(`[${source.title} · ${source.date}](${source.url})`), `${lab.id}/${item.holder}: missing cited source on its row: ${source.url}`);
        }
      }
    }
  }
});
