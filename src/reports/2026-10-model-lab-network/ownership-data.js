import openai from './ownership/openai.json';
import anthropic from './ownership/anthropic.json';
import deepmind from './ownership/deepmind.json';
import meta from './ownership/meta.json';
import xai from './ownership/xai.json';
import mistral from './ownership/mistral.json';

export const labs = [openai, anthropic, deepmind, meta, xai, mistral];
export const ownershipTitle = 'Model lab ownership and voting rights';
export const readingNote = 'Each table identifies the entity, date and share base. Bars use a 0–100% scale. Stripes mark the range allowed by a reported bound. Holdings can overlap where founders or institutions share voting authority.';
export const kindLabels = {
  equity: 'Equity interest',
  votes: 'Voting power',
  participation: 'Financing participation',
  control: 'Governance or control',
  undisclosed: 'Undisclosed holding',
  'public-float': 'Public float',
  employees: 'Employee interest',
  mixed: 'Combined holder group',
};

export function formatShare(row) {
  if (row.value !== null) return [row.qualifier, row.value + '%'].filter(Boolean).join(' ');
  if (row.kind === 'control') return 'See terms';
  if (row.kind === 'participation') return 'Participation only';
  return 'Share unverified';
}
