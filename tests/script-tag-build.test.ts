/**
 * The script-tag build and the require() path, checked at the seams.
 *
 * A page with no bundler loads one classic script per tier. Each tier file
 * must read the base (and, for the widget, the draw tier) from the page's
 * `OpenAlgoCharts` global, never inline its own copy, or it registers into a
 * registry `createChart` never reads. The build takes milliseconds, so the
 * files are built here, in memory, and looked at; scripts/check-exports.mjs
 * runs the ones in dist/ and compares their keys with the declarations, and
 * tests/e2e/script-tag.spec.ts draws with them in three browsers.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import pkg from '../package.json';
import sizeLimit from '../.size-limit.json';
// @ts-expect-error build.mjs is plain JS with no declaration file; the shape used here is `Build` below.
import * as buildScript from '../scripts/build.mjs';

interface Output {
  path: string;
  kind: string;
  text(): Promise<string>;
}
interface Build {
  TIERS: string[];
  nameOf(tier: string): string;
  modules(tier: string): Promise<{ outputs: Output[] }>;
  script(tier: string): Promise<{ outputs: Output[] }>;
}
const { TIERS, nameOf, modules, script } = buildScript as unknown as Build;

/** Each tier's script-tag files, and the code of the one that is not a source map. */
const built = new Map<string, { files: string[]; code: string }>();
beforeAll(async () => {
  await Promise.all(
    TIERS.map(async (tier) => {
      const { outputs } = await script(tier);
      const code = await outputs.find((o) => o.kind === 'entry-point')!.text();
      built.set(tier, { files: outputs.map((o) => o.path.replace(/^\.\//, '')), code });
    }),
  );
});
const tiers = TIERS.filter((tier) => tier !== 'index');

const page = globalThis as { OpenAlgoCharts?: unknown };
afterEach(() => {
  delete page.OpenAlgoCharts;
});
const load = (tier: string) => () => new Function(built.get(tier)!.code)();

describe('every tier has a classic-script file', () => {
  it('the base file and global are the ones every release has shipped', () => {
    expect(built.get('index')!.files.sort()).toEqual(['openalgo-charts.standalone.js', 'openalgo-charts.standalone.js.map']);
    load('index')();
    expect(page.OpenAlgoCharts).toHaveProperty('createChart');
    expect(pkg.unpkg).toBe('dist/openalgo-charts.standalone.js');
    expect(pkg.jsdelivr).toBe('dist/openalgo-charts.standalone.js');
  });

  it('a tier is one file beside its ESM file, which adds itself to the global under its subpath name', () => {
    load('index')();
    // In page order: the widget reads the draw tier.
    for (const tier of tiers) {
      expect(built.get(tier)!.files, tier).toEqual([`openalgo-charts.${tier}.standalone.js`]);
      load(tier)();
      expect(page.OpenAlgoCharts, tier).toHaveProperty(tier);
    }
  });
});

describe("a tier file uses the page's base, never a private copy", () => {
  it('registers into the base the page loaded', () => {
    load('index')();
    const base = page.OpenAlgoCharts as { registeredIndicators(): unknown[] };
    const before = base.registeredIndicators().length;
    load('indicators')();
    expect(base.registeredIndicators().length).toBeGreaterThan(before);
  });

  it('needs the tier files its ESM build imports, and no other', async () => {
    for (const tier of tiers) {
      const { outputs } = await modules(tier);
      const code = (await Promise.all(outputs.filter((o) => o.path.endsWith('.mjs')).map((o) => o.text()))).join('\n');
      const imported = tiers.filter((other) => other !== tier && code.includes(`"./${nameOf(other)}.mjs"`));
      const banner = built.get(tier)!.code.split('\n')[0]!;
      expect(
        tiers.filter((other) => banner.includes(`${nameOf(other)}.standalone.js`) && other !== tier),
        tier,
      ).toEqual(imported);
    }
  });

  it('the widget carries its first-use parts, since a classic script cannot share a split chunk', () => {
    expect(built.get('widget')!.code).not.toMatch(/\bimport\(/);
    expect(built.get('widget')!.code).toContain('oac-keys-dialog');
  });
});

describe('a tier file loaded out of order says what to load first', () => {
  it('with no base on the page, names the base file', () => {
    expect(load('profile')).toThrow('openalgo-charts.profile.standalone.js needs openalgo-charts.standalone.js loaded before it');
    expect(load('draw')).toThrow('openalgo-charts.draw.standalone.js needs openalgo-charts.standalone.js loaded before it');
  });

  it('the widget with the base but no draw tier names both files', () => {
    load('index')();
    expect(load('widget')).toThrow(
      'openalgo-charts.widget.standalone.js needs openalgo-charts.standalone.js and openalgo-charts.draw.standalone.js loaded before it',
    );
    load('draw')();
    expect(load('widget')).not.toThrow();
  });
});

describe('the script-tag build is budgeted', () => {
  it('one row measures all nine files together', () => {
    const rows = (sizeLimit as { path: string | string[] }[]).filter(
      (r) => Array.isArray(r.path) && r.path.every((p) => p.endsWith('.standalone.js')),
    );
    expect(rows).toHaveLength(1);
    expect([...(rows[0].path as string[])].sort()).toEqual(TIERS.map((tier) => `dist/${nameOf(tier)}.standalone.js`).sort());
  });
});

describe('require() reaches the same ESM files, never a CommonJS copy', () => {
  it('each export resolves require through a default condition to its import file', () => {
    for (const [spec, entry] of Object.entries(pkg.exports as Record<string, Record<string, string>>)) {
      expect(Object.keys(entry), spec).toEqual(['types', 'import', 'default']);
      expect(entry.default, spec).toBe(entry.import);
    }
    expect((pkg as { main?: string }).main).toBeUndefined();
    expect(pkg.type).toBe('module');
  });
});
