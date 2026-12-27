/** Library version string. Matches package.json (including locally prepared releases). */
export const VERSION = '0.1.0';

/** Returns the current library version. */
export function version(): string {
  return VERSION;
}
