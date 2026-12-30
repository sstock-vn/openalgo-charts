/** Text coloring is independent of the footprint's background display mode. */
export type FootprintTextColorMode = 'contrast' | 'side' | 'delta' | 'dominant' | 'imbalance' | 'volume';
interface FootprintTextColorInput {
    mode: FootprintTextColorMode;
    side: 'bid' | 'ask' | 'single';
    bidVol: number;
    askVol: number;
    peak: number;
    /** Diagonal flag for this displayed side; supplied by the footprint analytics. */
    hot: boolean;
    neutral: string;
    buy: string;
    sell: string;
    /** Resolved opaque background immediately behind the number. */
    background: string;
}
/**
 * Keep readable preferences; otherwise mix toward black or white until WCAG
 * normal-text contrast reaches 4.5:1. Ten bounded bisection steps retain as much
 * of the selected hue as the chosen direction allows. Text alpha is composited
 * first; corrections are opaque. Callers must resolve translucent backgrounds
 * against their backplate. Unknown backgrounds preserve the caller preference;
 * an unknown preference on a known background falls back to black/white.
 */
export declare function readableTextColor(preferred: string, background: string): string;
/**
 * Select a text palette, then enforce contrast against the displayed fill.
 * Volume uses a continuous neutral-to-directional blend of quantity / peak,
 * clamped to [0, 1]. Single labels use total volume and row-delta direction;
 * bid/ask labels use their own quantity. Tied single labels remain neutral.
 */
export declare function footprintTextColor(input: FootprintTextColorInput): string;
export {};
