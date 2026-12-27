// The types of compat-packages.mjs, for tests/saved-documents.test.ts.

export const BASELINES: readonly { version: string; why: string }[];
export const LEGACY_BASELINES: readonly { version: string; why: string }[];
export const DOCUMENT_RELEASES: readonly { version: string; why: string }[];
export function packedRelease(version: string): string;
