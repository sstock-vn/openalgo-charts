/**
 * The widget tier's packaging, checked at the seams.
 *
 * A tier is declared in five places that nothing ties together: the tiers of
 * scripts/build.mjs, package.json `exports`, `.size-limit.json`, `typedoc.json` and the
 * tsconfig path map. CLAUDE.md records what happens when one of them lags (the
 * API reference documented four tiers of seven for several releases), so this
 * suite cross-checks the five against each other rather than pinning the
 * widget's rows alone: a ninth tier added to one list and not the rest fails
 * here too.
 *
 * The ESLint half runs the real linter over probe snippets, because the tier
 * ACL is the only thing that keeps the engine DOM-free once a DOM tier exists,
 * and a rule that is merely written down is not a rule.
 */
import { describe, it, expect } from 'vitest';
import { ESLint } from 'eslint';
import pkg from '../package.json';
import sizeLimit from '../.size-limit.json';
import typedoc from '../typedoc.json';
import tsconfig from '../tsconfig.json';
// @ts-expect-error build.mjs is plain JS with no declaration file; the shape used here is `Build` below.
import * as buildScript from '../scripts/build.mjs';
import checkDtsSource from '../scripts/check-dts.mjs?raw';
import checkShakeSource from '../scripts/check-shake.mjs?raw';
import skillsCoverageSource from '../scripts/check-skills-coverage.mjs?raw';

// The repo root as a filesystem path, taken from this module's URL. Nothing
// else in tests/ touches Node, so the suite carries no Node typings, and ESLint
// wants absolute paths for its cwd and for the probe files. Same drive-letter
// fix-up as the scripts.
const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const at = (rel: string) => ROOT + rel;
const PKG = '@sstock/charts';
const WIDGET_BUNDLE = 'dist/openalgo-charts.widget.mjs';
/** The part of the shell its first-use parts share, which the tier file imports. */
const WIDGET_SHELL = 'dist/openalgo-charts.widget.index-*.mjs';
const WIDGET_TYPES = './dist/widget/index.d.ts';

interface Build {
  TIERS: string[];
  entryOf(tier: string): string;
  nameOf(tier: string): string;
  modules(tier: string): Promise<{ outputs: { path: string; kind: string; text(): Promise<string> }[] }>;
}
const { TIERS, entryOf, nameOf, modules } = buildScript as unknown as Build;

const specifierOf = (tier: string) => (tier === 'index' ? PKG : `${PKG}/${tier}`);
const bundleOf = (tier: string) => `dist/${nameOf(tier)}.mjs`;
const sourceOf = (tier: string) => entryOf(tier).slice(ROOT.length);

/** `./draw` in `exports` is `@sstock/charts/draw`; `.` is the bare name. */
const specifierOfExport = (key: string) => (key === '.' ? PKG : `${PKG}/${key.slice(2)}`);

const exportsMap = pkg.exports as Record<string, { types: string; import: string; default: string }>;
const sizeRows = sizeLimit as { name: string; path: string | string[]; limit: string }[];
const pathsOf = (row: { path: string | string[] }) => (Array.isArray(row.path) ? row.path : [row.path]);

describe('the widget is a tier bundle like the other eight', () => {
  it('is built from src/widget/index.ts', () => {
    expect(TIERS).toContain('widget');
    expect(sourceOf('widget')).toBe('src/widget/index.ts');
    expect(bundleOf('widget')).toBe(WIDGET_BUNDLE);
  });

  it('every tier bundle is a package export with matching types, and every export is a bundle', () => {
    const fromExports = new Map(Object.keys(exportsMap).map((k) => [specifierOfExport(k), exportsMap[k]]));
    expect([...fromExports.keys()].sort()).toEqual(TIERS.map(specifierOf).sort());
    for (const tier of TIERS) {
      const entry = fromExports.get(specifierOf(tier))!;
      expect(entry.import).toBe(`./${bundleOf(tier)}`);
      // A declaration is written where its source file is.
      expect(entry.types).toBe(`./${sourceOf(tier).replace(/^src/, 'dist').replace(/\.ts$/, '.d.ts')}`);
    }
    expect(exportsMap['./widget']).toEqual({ types: WIDGET_TYPES, import: `./${WIDGET_BUNDLE}`, default: `./${WIDGET_BUNDLE}` });
  });

  it('typedoc documents every tier entry point', () => {
    expect([...typedoc.entryPoints].sort()).toEqual(TIERS.map(sourceOf).sort());
  });

  it('tsconfig maps every tier specifier to its source entry', () => {
    const paths = tsconfig.compilerOptions.paths as Record<string, string[]>;
    for (const tier of TIERS) expect(paths[specifierOf(tier)]).toEqual([`./${sourceOf(tier)}`]);
  });
});

describe('the widget shares one engine with the page rather than inlining a second', () => {
  /** What a tier's build writes: every .mjs by name, with the files it imports. */
  async function files(tier: string): Promise<Map<string, { code: string; statics: string[] }>> {
    const { outputs } = await modules(tier);
    const out = new Map<string, { code: string; statics: string[] }>();
    for (const o of outputs.filter((x) => x.path.endsWith('.mjs'))) {
      const code = await o.text();
      // Minified: `import{a as b}from"./x.mjs"` and `import"./x.mjs"`, never `import("./x.mjs")`.
      const statics = [...code.matchAll(/(?:\bfrom|\bimport)"([@\w./-]+)"/g)].map((m) => m[1]!);
      out.set(o.path.replace(/^\.\//, ''), { code, statics: [...new Set(statics)] });
    }
    return out;
  }

  it('imports the base and the draw tier as sibling paths, so dist/ serves with no import map', async () => {
    const widget = await files('widget');
    const imported = new Set([...widget.values()].flatMap((f) => f.statics));
    expect(imported).toContain('./openalgo-charts.mjs');
    expect(imported).toContain('./openalgo-charts.draw.mjs');
    // Each import is a tier or a file of the widget's own: no bare specifier is left.
    for (const path of imported) {
      const name = path.replace(/^\.\//, '');
      expect(widget.has(name) || TIERS.some((tier) => `${nameOf(tier)}.mjs` === name), path).toBe(true);
    }
  });

  it('writes its first-use parts beside it, and loads none of them with the tier file', async () => {
    const widget = await files('widget');
    // The hash: a part imports the shell's helpers by minified names, so a
    // tier file must never be handed a part a cache kept from another build.
    const parts = [...widget.keys()].filter((name) => name !== 'openalgo-charts.widget.mjs');
    for (const name of parts) expect(name).toMatch(/^openalgo-charts\.widget\.[a-z-]+-[a-z0-9]{8}\.mjs$/);
    expect(parts.some((name) => name.includes('.keymap-editor-'))).toBe(true);
    // The tier file and the chunks it imports are the shell; the size rows tell them from the parts by this name.
    const shell = widget.get('openalgo-charts.widget.mjs')!.statics.filter((path) => path.includes('.widget.'));
    expect(shell).toHaveLength(1);
    expect(shell[0]).toMatch(/\.widget\.index-/);
  });

  it('the base entry stays a self-contained bundle', async () => {
    const base = await files('index');
    expect([...base.keys()]).toEqual(['openalgo-charts.mjs']);
    expect(base.get('openalgo-charts.mjs')!.statics).toEqual([]);
  });
});

describe('the widget is budgeted', () => {
  it('has its own size-limit row', () => {
    const own = sizeRows.filter((r) => pathsOf(r).join() === [WIDGET_BUNDLE, WIDGET_SHELL].join());
    expect(own).toHaveLength(1);
    // Exact bytes avoid decimal kB rounding one byte below a measured limit.
    expect(own[0].limit).toMatch(/^\d+(?:\.\d+)? (?:kB|B)$/);
    expect(Number.parseFloat(own[0].limit)).toBeGreaterThan(0);
  });

  it('its first-use parts have a row, by glob, since each name changes with its content', () => {
    expect(sizeRows.filter((r) => r.path === 'dist/openalgo-charts.widget.!(index)-*.mjs')).toHaveLength(1);
  });

  it('the Everything row measures every tier bundle, the widget included', () => {
    const everything = sizeRows.find((r) => r.name.startsWith('Everything'))!;
    const measured = pathsOf(everything).sort();
    expect(measured).toEqual([...TIERS.map(bundleOf), WIDGET_SHELL].sort());
  });

  it('the terminal row is the set one createWidget call loads', () => {
    const terminal = sizeRows.find((r) => r.name.startsWith('Widget terminal'))!;
    expect(pathsOf(terminal).sort()).toEqual(
      ['dist/openalgo-charts.mjs', 'dist/openalgo-charts.draw.mjs', 'dist/openalgo-charts.indicators.mjs', WIDGET_BUNDLE, WIDGET_SHELL].sort(),
    );
  });

  it('is marked as having side effects, like the other registering tiers', () => {
    expect(pkg.sideEffects).toContain(`./${WIDGET_BUNDLE}`);
    expect(pkg.sideEffects).toContain('**/widget/**');
  });
});

describe('the tier ACL keeps the engine DOM-free', () => {
  const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: at('eslint.config.js') });

  /** Lint a one-import probe as if it lived at `file`; return the ACL messages. */
  async function acl(file: string, spec: string): Promise<string[]> {
    const code = `import { x } from '${spec}';\nexport const y = x;\n`;
    const [result] = await eslint.lintText(code, { filePath: at(file) });
    return result.messages.filter((m) => m.ruleId === 'no-restricted-imports').map((m) => m.message);
  }

  it('the base tier cannot import the widget', async () => {
    expect(await acl('src/core/probe.ts', '../widget/index')).toHaveLength(1);
    expect(await acl('src/render/probe.ts', '../widget/dialogs/settings')).toHaveLength(1);
  });

  it('no other lazy tier can import the widget', async () => {
    for (const tier of ['draw', 'indicators', 'trade', 'transform', 'profile', 'webgl']) {
      expect(await acl(`src/${tier}/probe.ts`, '../widget/index'), tier).toHaveLength(1);
    }
  });

  it('the widget reaches the draw tier through its package specifier only', async () => {
    const [relative] = await acl('src/widget/probe.ts', '../draw/index');
    expect(relative).toContain("'@sstock/charts/draw'");
    expect(await acl('src/widget/dialogs/probe.ts', '../../draw/controller')).toHaveLength(1);
    expect(await acl('src/widget/probe.ts', '@sstock/charts/draw')).toHaveLength(0);
  });

  it('the widget takes Chart from the package, never from core', async () => {
    const [relative] = await acl('src/widget/probe.ts', '../core/chart');
    expect(relative).toContain("'@sstock/charts'");
    expect(await acl('src/widget/probe.ts', '../index')).toHaveLength(1);
    expect(await acl('src/widget/probe.ts', '@sstock/charts')).toHaveLength(0);
  });

  it('the widget may still import pure helpers by path, as every tier does', async () => {
    expect(await acl('src/widget/probe.ts', '../helpers/math')).toHaveLength(0);
    expect(await acl('src/widget/probe.ts', './styles')).toHaveLength(0);
  });
});

describe('the build guards know the tier exists', () => {
  // These scripts run against dist/, which the unit suite never builds, so the
  // assertion is on their source: each names the widget where it enumerates
  // tiers. Weak, but it catches the tier being dropped from a list.
  it('check-dts guards the widget declarations against inlining the draw tier', () => {
    expect(checkDtsSource).toContain("'dist/widget/index.d.ts'");
    expect(checkDtsSource).toContain("'declare class DrawingController'");
  });

  it('check-shake asserts a chart-only import carries no widget', () => {
    expect(checkShakeSource).toContain("'oac-widget'");
  });

  it('skills coverage enumerates the widget tier', () => {
    expect(skillsCoverageSource).toContain("widget: 'openalgo-charts.widget.mjs'");
  });
});
