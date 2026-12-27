/** The drawing and handle a hit id names (null for the body), or null when it names no drawing. */
export declare function readHitId(hit: string | null | undefined): {
    id: string;
    handle: number | null;
} | null;
