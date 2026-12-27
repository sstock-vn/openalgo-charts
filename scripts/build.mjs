/**
 * Build `dist/` with Bun's bundler: `bun run build`, or `bun scripts/build.mjs --watch`.
 *
 * One entry point per loadable tier (see ARCHITECTURE.md section 2). The widget is the only tier that ships DOM.
 * Workspace documents and storage are separate, so persistence does not increase the base engine or widget download.
 *
 * Every tier is its own bundle, so anything it deep-imports from the base is inlined: a second, private copy. That is
 * only a size cost for pure functions, but for the registries (chart types, indicators) it is a correctness bug: a tier
 * would register into a Map that `createChart` never reads. Tiers therefore import shared runtime state from
 * `@sstock/charts`, which is external for tier builds and emitted as a plain import. The same rule holds one level up:
 * the widget builds on the draw tier, so `@sstock/charts/draw` and every other tier specifier are external too. A widget
 * that inlined the draw tier would carry a second `DrawingController` class, and `instanceof` would stop agreeing.
 *
 * Bun does not lower syntax, so `dist/` runs where the source's own syntax does: ES2022.
 *
 * The packaging tests import `modules` and `script`, and build in memory by leaving `outdir` out.
 */
import { rmSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');

const PKG = '@sstock/charts';
const GLOBAL = 'OpenAlgoCharts';
export const TIERS = ['index', 'trade', 'transform', 'profile', 'indicators', 'draw', 'webgl', 'widget', 'workspace'];

export const entryOf = (tier) => join(root, 'src', tier === 'index' ? 'index.ts' : `${tier}/index.ts`);
/** A tier's file name in dist/, without `.mjs` or `.standalone.js`. */
export const nameOf = (tier) => (tier === 'index' ? 'openalgo-charts' : `openalgo-charts.${tier}`);
const tierOf = (specifier) => (specifier === PKG ? 'index' : specifier.slice(PKG.length + 1));
const globalOf = (tier) => (tier === 'index' ? GLOBAL : `${GLOBAL}.${tier}`);
const SELF = /^@sstock\/charts(\/|$)/;

const build = async (options) => {
  const result = await Bun.build({ root: join(root, 'src'), target: 'browser', minify: true, ...options });
  for (const log of result.logs) if (log.level === 'error') console.error(log);
  // Bun has no option to leave the sources' text out of a source map, and with it dist/ is twice the size.
  if (options.outdir !== undefined) {
    const maps = result.outputs.filter((output) => output.kind === 'sourcemap');
    await Promise.all(
      maps.map(async ({ path }) => {
        const map = await Bun.file(path).json();
        delete map.sourcesContent;
        await Bun.write(path, JSON.stringify(map));
      }),
    );
  }
  return result;
};

/**
 * Emit each shared import as a path relative to the tier bundle rather than the bare specifier, so
 * `<script type="module">` loading /dist/*.mjs straight from a server works with no import map. Bundlers and Node
 * resolve the relative path just as happily.
 */
const siblingTiers = {
  name: 'sibling-tiers',
  setup: (b) => b.onResolve({ filter: SELF }, ({ path }) => ({ path: `./${nameOf(tierOf(path))}.mjs`, external: true })),
};

/**
 * The ES module build. The widget loads the UI a user has to open (the shortcuts editor, the Layouts menu, the templates
 * list, the grid bar's menus) with `import()` on first use (src/widget/lazy.ts). Those chunks are written beside the
 * tier as `openalgo-charts.widget.<part>-<hash>.mjs`: a chunk resolves against the tier's own URL, so a CDN or
 * `type="module"` page needs nothing more, and a bundler follows the import and splits it the same way. What the tier
 * file and its parts share is in chunks of its own, which the tier file imports: Bun never lets a chunk import an entry
 * file whose name carries no hash. The shell's is `openalgo-charts.widget.index-<hash>.mjs`. A content hash makes a new tier file ask for its own parts, never an old copy a
 * browser or proxy kept from the release before.
 */
export const modules = (tier, outdir) =>
  build({
    outdir,
    entrypoints: [entryOf(tier)],
    format: 'esm',
    splitting: tier === 'widget',
    sourcemap: 'linked',
    naming: { entry: `${nameOf(tier)}.mjs`, chunk: `${nameOf(tier)}.[name]-[hash].mjs` },
    plugins: tier === 'index' ? [] : [siblingTiers],
  });

/**
 * The script-tag build: one classic script per tier, for a page that loads no modules. The base file defines the
 * `OpenAlgoCharts` global and each tier file adds itself to it under its subpath name, so
 * `import { X } from '@sstock/charts/draw'` reads `OpenAlgoCharts.draw.X`. A key per tier rather than one flat object
 * keeps two tiers' names from colliding (base and widget both export `withAlpha`, with different code).
 *
 * Bun's IIFE format does not name the bundle's exports (bun.com/docs/bundler#format), so a small entry assigns them, and
 * the other tiers are read from the global, never bundled: a tier must register into the base the page loaded. The
 * banner stops a file before it runs when what it reads is missing, and names the files to load first, where it would
 * otherwise fail somewhere inside with a bare TypeError.
 *
 * The widget's first-use parts are bundled into its file: a classic script cannot share a split chunk, and a part
 * fetched as a module would import the ESM base, whose registries are not the ones on the page. Only the base script
 * ships a source map: maps for the tier scripts were half a megabyte of every install.
 */
export const script = async (tier, outdir) => {
  const needs = new Set();
  const entry = join(root, 'src', `script-tag-${tier}.ts`);
  const options = {
    entrypoints: [entry],
    files: {
      [entry]: `import * as tier from ${JSON.stringify(entryOf(tier))};\n${tier === 'index' ? `globalThis.${GLOBAL}` : globalOf(tier)} = { ...tier };`,
    },
    format: 'iife',
    sourcemap: tier === 'index' ? 'linked' : 'none',
    naming: { entry: `${nameOf(tier)}.standalone.js` },
    plugins: [
      {
        name: 'page-tiers',
        setup(b) {
          if (tier === 'index') return;
          b.onResolve({ filter: SELF }, ({ path }) => {
            needs.add(tierOf(path));
            return { path, namespace: 'page' };
          });
          b.onLoad({ filter: /.*/, namespace: 'page' }, ({ path }) => ({ contents: `module.exports = ${globalOf(tierOf(path))};`, loader: 'js' }));
        },
      },
    ],
  };
  if (tier === 'index') return build({ ...options, outdir });
  // The banner lists what the tier imports, which the first pass collects.
  await build(options);
  const tiers = TIERS.filter((name) => name !== 'index' && needs.has(name));
  const missing = [`typeof ${GLOBAL}=="undefined"`, ...tiers.map((name) => `!${globalOf(name)}`)].join('||');
  const first = ['index', ...tiers].map((name) => `${nameOf(name)}.standalone.js`).join(' and ');
  return build({
    ...options,
    outdir,
    banner: `if(${missing})throw new Error(${JSON.stringify(`${nameOf(tier)}.standalone.js needs ${first} loaded before it`)});`,
  });
};

/** The combined bundle (base and every tier in one module instance), for the docs' live demos only: not published. */
const combined = () =>
  build({ outdir: dist, entrypoints: [join(root, 'src/all.ts')], format: 'esm', sourcemap: 'linked', naming: { entry: 'openalgo-charts.all.mjs' } });

/**
 * The declarations: one `.d.ts` per source file, where the source file is, so a class has one declaration whichever
 * tier names it. Bun type checks first and fails on an error. The JavaScript this build makes is left out.
 */
const declarations = async () => {
  const { success, outputs } = await build({
    entrypoints: TIERS.map(entryOf),
    splitting: true,
    dts: true,
    external: [PKG, `${PKG}/*`],
  });
  const files = outputs.filter((output) => output.kind === 'declaration');
  await Promise.all(files.map((file) => Bun.write(join(dist, file.path), file)));
  return { success: success && files.length > 0 };
};

async function run() {
  const start = performance.now();
  rmSync(dist, { recursive: true, force: true });
  const results = await Promise.all([
    ...TIERS.map((tier) => modules(tier, dist)),
    ...TIERS.map((tier) => script(tier, dist)),
    combined(),
    declarations(),
  ]);
  const failed = results.some((result) => !result.success);
  if (!failed) console.log(`build: ${TIERS.length} tiers, their script tags and declarations in ${Math.round(performance.now() - start)} ms`);
  return !failed;
}

if (import.meta.main) {
  if (!(await run())) process.exitCode = 1;
  if (process.argv.includes('--watch')) {
    let timer;
    watch(join(root, 'src'), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(run, 50);
    });
  }
}
