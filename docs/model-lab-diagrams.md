# Model Lab Network diagrams

The report displays five first-party SVGs generated from the Mermaid fences in
`public/research-topics/model-lab-network/{openai-research,research}.md`. The
original Markdown and the network iframe are unchanged. Within the report
the diagrams can be panned, fit to the viewport, or opened at full size. No CDN,
Mermaid library, or inline SVG evaluation is needed in the browser.

When a diagram changes, pack the pinned official Mermaid browser artifact in a
temporary directory and generate the assets from the repository root:

```sh
tooling=$(mktemp -d)
(cd "$tooling" && npm pack --ignore-scripts mermaid@12.4.1 &&
  tar -xf mermaid-12.4.1.tgz package/dist/mermaid.min.js)
node scripts/model-lab-diagrams.mjs --generate "$tooling/package/dist/mermaid.min.js"
```

The generator verifies SHA-256 of the bundle and renders through the repository's
existing Puppeteer (Chromium required only for generation). It does not fetch
remote resources while rendering. A font such as PingFang SC, Microsoft YaHei,
or Noto Sans CJK SC is needed for measuring Chinese text. Review all changed SVGs
and commit them alongside `diagram-manifest.json` and the source changes. When
adding/removing/reordering blocks, update `diagramSpecs` in
`src/reports/2026-10-model-lab-network/diagram-markup.js` at the same time.

`npm run build` checks that all sources, SVG hashes, and dimensions agree before
bundling. The diagram filenames use their content hash so the report can update
without waiting for stale browser assets to expire.

For browser acceptance, serve the built site with `npm run preview` and run
`node scripts/tests/model-lab-rendering.mjs`. Set `MODEL_LAB_TEST_URL` to use a
different preview origin. The test blocks third-party requests and covers
desktop, iPad portrait/landscape, and phone-sized viewports.
