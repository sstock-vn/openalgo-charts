export { WebGL2Backend, GlDevice, sharedGlDevice, isWebGL2Supported, createWebGL2Backend } from '../render/webgl/index.js';
export type { GlSurface, VertexBatch, ColorCache, PremultipliedRgba } from '../render/webgl/index.js';
export declare const WEBGL_TIER: 'webgl';
/**
 * Register the WebGL2 backend. Called as a side effect when this tier is
 * imported, and exported so a consumer whose bundler tree-shakes a bare
 * `import '@sstock/charts/webgl'` can call it explicitly. Idempotent.
 */
export declare function registerWebGL2Renderer(): void;
