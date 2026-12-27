/**
 * The id a drawing answers the chart's hit-test with: `draw:<id>` for its body
 * and `draw:<id>#<n>` for its handle `n`.
 */
const PREFIX = 'draw:';

/** The drawing and handle a hit id names (null for the body), or null when it names no drawing. */
export function readHitId(hit: string | null | undefined): { id: string; handle: number | null } | null {
  if (hit?.startsWith(PREFIX) !== true) return null;
  const [id, handle] = hit.slice(PREFIX.length).split('#') as [string, string?]; // a split has a first part
  return { id, handle: handle === undefined ? null : Number(handle) };
}
