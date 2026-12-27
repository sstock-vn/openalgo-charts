/// <reference types="bun-types/vitest" />
/**
 * Types for what `bun test` gives the suite: the "vitest" module, which it provides itself (the package is not
 * installed), `?raw` for a file's text and `import.meta.glob`. The full `bun-types` stays out: it would type the suite
 * with Node's globals, which the library may not use.
 */
declare module '*?raw' {
  const text: string;
  export default text;
}

interface ImportMeta {
  glob<T = unknown>(pattern: string | string[], options: { eager: true; query?: string; import?: string }): Record<string, T>;
  glob<T = unknown>(pattern: string | string[], options?: { eager?: false; query?: string; import?: string }): Record<string, () => Promise<T>>;
}
