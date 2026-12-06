import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { diagramSpecs, readMermaidSources } from '../src/reports/2026-10-model-lab-network/diagram-markup.js';

const root = fileURLToPath(new URL('../public/research-topics/model-lab-network/', import.meta.url));
const out = path.join(root, 'diagrams');
const manifestFile = path.join(root, 'diagram-manifest.json');
const renderer = { name: 'mermaid', version: '12.4.1', browserBundleSha256: '9b5293fd4b93ee841010d1089147c585d2a29a7f9605070d2a0d8d3c32f90820' };
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

async function sources() {
  const entries = [];
  for (const [file, specs] of Object.entries(diagramSpecs)) {
    const diagrams = readMermaidSources(await readFile(path.join(root, file), 'utf8'));
    if (diagrams.length !== specs.length) throw new Error(`${file}: register every Mermaid fence in diagramSpecs`);
    entries.push(...diagrams.map((source, index) => ({ ...specs[index], source })));
  }
  return entries;
}

function dimensions(svg) {
  // The fixed viewBox is needed for opened SVGs and for stable geometry before image load.
  const viewBox = svg.match(/^<svg\b[^>]*\bviewBox="([^"]+)"/)?.[1].split(/[ ,]+/).map(Number);
  if (!viewBox || viewBox.length !== 4 || !viewBox.every(Number.isFinite) || viewBox[2] <= 0 || viewBox[3] <= 0) {
    throw new Error('Diagram SVG has no usable viewBox');
  }
  // Mermaid runs in strict mode. Verify artifacts have no executable elements or off-site links.
  if (/<(?:script|iframe|object|embed)\b|\son[a-z]+=|\s(?:xlink:)?href="(?!#)|url\(\s*'?"?(?:https?:|\/\/)/i.test(svg)) {
    throw new Error('Diagram SVG contains an unexpected external reference or active content');
  }
  return { width: Math.ceil(viewBox[2]), height: Math.ceil(viewBox[3]) };
}

async function check(entries) {
  const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
  if (JSON.stringify(manifest.renderer) !== JSON.stringify(renderer) || Object.keys(manifest.diagrams).length !== entries.length) {
    throw new Error('Diagram manifest is stale; regenerate it');
  }
  const files = [];
  for (const { id, source } of entries) {
    const item = manifest.diagrams[id];
    if (!item || item.sourceSha256 !== sha256(source)) throw new Error(`${id}: source changed; regenerate diagrams`);
    if (!new RegExp(`^${id}-[a-f0-9]{12}\\.svg$`).test(item.file)) throw new Error(`${id}: invalid asset name`);
    const svg = await readFile(path.join(out, item.file), 'utf8');
    const size = dimensions(svg);
    if (item.file !== `${id}-${sha256(svg).slice(0, 12)}.svg` || size.width !== item.width || size.height !== item.height) {
      throw new Error(`${id}: diagram hash or dimensions do not match`);
    }
    files.push(item.file);
  }
  const disk = (await readdir(out)).sort();
  if (JSON.stringify(files.sort()) !== JSON.stringify(disk)) throw new Error('Unexpected diagram assets on disk');
  console.log(`Verified ${entries.length} Model Lab Network Mermaid diagrams.`);
}

async function generate(entries, bundlePath) {
  const bundle = await readFile(bundlePath, 'utf8');
  if (sha256(bundle) !== renderer.browserBundleSha256) throw new Error('Unexpected Mermaid browser bundle checksum');
  // Chromium is a generator-only dependency; the deployed page uses the written SVG files.
  const { default: puppeteer } = await import('puppeteer');
  const browser = await puppeteer.launch({ headless: true });
  const results = [];
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', req => req.abort());
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: bundle });
    for (const { id, title, lang, source } of entries) {
      console.log(`Rendering ${id}`);
      const svg = await page.evaluate(async ({ id, title, lang, source }) => {
        const renderer = globalThis.mermaid;
        renderer.initialize({
          startOnLoad: false, securityLevel: 'strict', theme: 'dark',
          deterministicIds: true, deterministicIDSeed: id,
          fontFamily: 'Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
          htmlLabels: false,
          flowchart: { useMaxWidth: false, wrappingWidth: 230 },
          timeline: { useMaxWidth: false },
        });
        // This is authored report source, not a user input channel.
        // A leading ">" in a quoted flowchart label can be treated as a Markdown
        // blockquote marker. Use the typographic greater-than glyph; the
        // underlying financial bound is unchanged.
        const input = source.startsWith('flowchart')
          ? source.replace(/">(?=\s)/g, '"＞')
          : source;
        await renderer.parse(input);
        const { svg } = await renderer.render(id, input);
        const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
        const element = doc.documentElement;
        if (element.localName !== 'svg') throw new Error(`Invalid Mermaid SVG: ${element.textContent}`);
        if (source.startsWith('flowchart')) {
          const normalize = text => text.normalize('NFKC').replace(/<br\s*\/?>/gi, '').replace(/\s+/g, '');
          const visible = new Set([...element.querySelectorAll('text')].map(node => normalize(node.textContent)));
          for (const [, label] of source.matchAll(/"([^"\n]+)"/g)) {
            if (!visible.has(normalize(label))) throw new Error(`${id}: render lost the original label ${label}`);
          }
          // Opaque labels keep connector strokes from cutting through the lettering.
          const style = doc.createElementNS(element.namespaceURI, 'style');
          style.textContent = `#${id} .edgeLabel rect.background { opacity: 1; fill: #334155; }`;
          element.append(style);
        }
        const bounds = element.getAttribute('viewBox')?.split(/[ ,]+/).map(Number);
        element.removeAttribute('style');
        element.setAttribute('width', Math.ceil(bounds[2]));
        element.setAttribute('height', Math.ceil(bounds[3]));
        element.setAttribute('role', 'img');
        element.setAttribute('lang', lang);
        element.removeAttribute('aria-roledescription');
        element.removeAttribute('aria-describedby');
        element.setAttribute('aria-label', title);
        const heading = doc.createElementNS(element.namespaceURI, 'title');
        heading.textContent = title;
        element.prepend(heading);
        return new XMLSerializer().serializeToString(element) + '\n';
      }, { id, title, lang, source });
      const file = `${id}-${sha256(svg).slice(0, 12)}.svg`;
      results.push({ id, svg, item: { file, sourceSha256: sha256(source), ...dimensions(svg) } });
    }
  } finally {
    await browser.close();
  }
  await mkdir(out, { recursive: true });
  for (const { item, svg } of results) await writeFile(path.join(out, item.file), svg);
  await writeFile(manifestFile, JSON.stringify({
    renderer, diagrams: Object.fromEntries(results.map(({ id, item }) => [id, item])),
  }, null, 2) + '\n');
  for (const file of await readdir(out)) {
    if (/^[a-z-]+-[a-f0-9]{12}\.svg$/.test(file) && !results.some(({ item }) => item.file === file)) {
      await rm(path.join(out, file));
    }
  }
}

const entries = await sources();
const [action, bundlePath] = process.argv.slice(2);
if (action === '--generate' && bundlePath) await generate(entries, bundlePath);
else if (action !== '--check' || bundlePath) {
  throw new Error('Usage: model-lab-diagrams.mjs --check | --generate /path/to/mermaid/dist/mermaid.min.js');
}
await check(entries);
