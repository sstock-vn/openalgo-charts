/** For check-script-engine.mjs: resolve the engine's two specifiers to the built checkout under test. */
import { resolve } from 'node:path';

const root = process.env.SCRIPT_ENGINE_ROOT;
if (!root) throw new Error('SCRIPT_ENGINE_ROOT must name a built script engine checkout');
const FILES = {
  'script-engine-under-test': 'dist/core/index.js',
  'script-engine-under-test/adapters/charts': 'dist/adapters/charts/index.js',
};

Bun.plugin({
  name: 'script-engine-under-test',
  setup: (b) => b.onResolve({ filter: /^script-engine-under-test/ }, ({ path }) => ({ path: resolve(root, FILES[path]) })),
});
