import { companyAliases, verifiedFinancials } from './researchFinance.js';
const normalizeName = (name) => name.toLowerCase().replace(/[\s.&()（）/·-]/g, '');
const namesFor = (name) => [name, ...(companyAliases[name] ?? [])].map(normalizeName);
function matchesName(input, names) {
  return namesFor(input).some((name) => names.includes(name));
}

export function financeFor(company, records) {
  const names = namesFor(company);
  const verified = Object.entries(verifiedFinancials).find(([name]) => matchesName(name, names));
  if (verified) return verified[1];
  const candidates = records.filter((record) =>
    [record.companyName, ...(record.aliases ?? [])].some((name) => matchesName(name, names)),
  );
  const score = (record) =>
    record.finance.periods.filter(
      (period, index) => /A$/.test(period) && Number.isFinite(record.finance.series.revenue?.[index]),
    ).length;
  candidates.sort((a, b) => score(b) - score(a));
  const record = candidates.find((entry) => score(entry) > 0);
  if (!record) return null;
  const finance = record.finance;
  return {
    unit: finance.unit,
    ticker: record.companyProfile?.ticker,
    note: finance.note,
    sourceIds: ['finance', record.topics?.includes('semiconductor-upstream') ? 'upstream' : null],
    rows: finance.periods.flatMap((period, index) => {
      const row = [
        finance.series.revenue?.[index],
        finance.series.netProfit?.[index],
        finance.series.grossMargin?.[index],
      ];
      if (!/A$/.test(period) || !row.some(Number.isFinite)) return [];
      const flags = finance.flags?.approximateNetProfit;
      return [[period.replace(/A$/, ''), ...row, Array.isArray(flags) && flags[index]]];
    }),
  };
}
