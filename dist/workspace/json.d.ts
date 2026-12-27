export type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
/** What one read may hold: UTF-8 bytes, JSON values, and nesting. */
interface JsonLimits {
    bytes: number;
    nodes: number;
    depth: number;
}
/**
 * A whole catalog. Each document in it is held to `DOCUMENT` again when it is
 * parsed on its own, so this bounds only the work of reading the catalog at
 * once: ten documents at their limit, or a full list of ordinary layouts. A
 * catalog nests its documents two levels down (the list, then the entry).
 */
export declare const CATALOG: JsonLimits;
export declare class WorkspaceDocumentError extends Error {
    constructor(message: string);
}
export declare function readJson(input: unknown, limits?: JsonLimits): Json;
export declare function record(input: Json | undefined, label: string): Record<string, Json>;
export declare function list(input: Json | undefined, label: string, max: number): Json[];
export declare function string(input: Json | undefined, label: string, max?: number, empty?: boolean): string;
export declare function number(input: Json | undefined, label: string, min: number, max?: number, integer?: boolean): number;
export declare function boolean(input: Json | undefined, label: string, fallback?: boolean): boolean;
export declare function choice<T extends string>(input: Json | undefined, label: string, values: readonly T[], fallback?: T): T;
export {};
