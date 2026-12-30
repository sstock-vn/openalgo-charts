/**
 * OHLC-preserving conflation (ARCHITECTURE.md §4.4): what a zoomed-out series
 * pass draws instead of one mark per bar.
 *
 * Once bars are narrower than the stick a candle is drawn with, several of them
 * land in the same device-pixel column, and drawing each one paints the same
 * pixels over and over: 200,000 bars on a 1,000 px plot put two hundred marks
 * in every column where one would do. The level of detail at the end of this
 * file merges what shares a column into one OHLC-preserving stick (open =
 * first, close = last, high = max, low = min, volume = sum; never a lossy
 * average), so a frame costs the plot's width rather than the history's
 * length. It is on by default (`conflate`) and inert above its threshold: a
 * chart zoomed in far enough that every bar has a column of its own paints
 * exactly what it always did.
 *
 * The group helpers (`conflationGroupSize`, `conflateBars`, `conflateItems`,
 * `mergeBars`) merge fixed-size groups, for a host that downsamples bars
 * itself; the pane merges by column.
 */
import type { Bar } from './bar.js';
/**
 * How many source bars to merge per drawn bar. Returns 1 (no conflation) while
 * each bar is at least `minPx` wide; otherwise ceil(minPx / barWidthPx) scaled
 * by `factor` (higher = more aggressive smoothing).
 */
export declare function conflationGroupSize(barSpacing: number, dpr: number, minPx?: number, factor?: number): number;
/** Merge a single group of bars into one OHLC-preserving bar (uses the first bar's time). */
export declare function mergeBars(group: readonly Bar[]): Bar;
/** Conflate a bar series into groups of `groupSize` (identity when groupSize ≤ 1). */
export declare function conflateBars(bars: readonly Bar[], groupSize: number): Bar[];
/** Conflate already-projected draw items: merge bars and place x at the group centre. */
export declare function conflateItems<T extends {
    x: number;
    bar: Bar;
}>(items: readonly T[], groupSize: number): {
    x: number;
    bar: Bar;
}[];
/**
 * How the level of detail treats a series type while bars share columns, or
 * null for a type it leaves alone.
 *
 * `ohlc`: the types that draw each bar's range as a stick (candles, OHLC and
 * high-low bars). Everything in a column merges into one stick that keeps the
 * column's open, high, low and close, so the range drawn is the range traded.
 *
 * The types that draw a line through one value per bar keep real bars instead:
 * a merged bar would keep only the last close and lose every peak before it,
 * and a line joined across the whitespace a merge drops would bridge a gap.
 * They also keep their own colours that way.
 *
 * `line`: lines, steps, areas and baselines keep the first, the lowest, the
 * highest and the last bar of each unbroken run in a column. A line through
 * those four covers the pixels the line through every bar covers, and enters
 * and leaves the column where it did. A gap survives as one whitespace bar.
 *
 * `band`: the HLC area is a line through the closes over a band from the highs
 * to the lows, so it keeps what `line` keeps and the bars with the run's
 * highest high and lowest low as well, so its close line, both edges of its
 * band and its gaps reach the pixels they reach with every bar drawn.
 *
 * `column`: columns and histograms keep a column's lowest and highest bar.
 * Each is drawn from its base, so those two cover every pixel the rest would.
 *
 * Anything else, a host's renderer or the transform tier's, may read fields or
 * neighbours a merge cannot know about, and is drawn in full.
 */
export type LodKind = 'ohlc' | 'line' | 'band' | 'column';
export declare function lodKind(type: string): LodKind | null;
/**
 * Width in device px of one level-of-detail column: one mark of `kind`, times
 * `factor`. A mark then fills its column exactly and the next one starts where
 * it ends, so nothing is painted twice and no pixel is left out.
 */
export declare function lodColumnWidth(dpr: number, factor?: number, kind?: LodKind): number;
/**
 * Whether two bars can share a column: the bar spacing is under one column.
 * The pane asks it once per frame with a candle's column, so every series
 * crosses together: at the default factor under about one CSS px (exactly one
 * at a whole ratio). At or above it every bar keeps a column of its own and
 * the frame is drawn bar for bar, as it always was.
 */
export declare function lodActive(barSpacing: number, dpr: number, columnWidth: number): boolean;
/**
 * The streaming form of the level of detail: fed the visible bars left to
 * right, it hands each column's result to `emit` as soon as the next column
 * starts. Nothing is collected first, so a frame of 200,000 bars holds one
 * column's state rather than 200,000 items, and the merged bars are reused
 * from frame to frame rather than allocated per column. What `emit` receives
 * is valid until the next `begin`.
 */
interface LodColumns {
    /** Start one series' pass for a frame, in columns `lodColumnWidth(dpr, factor, kind)` wide. */
    begin(kind: LodKind, dpr: number, factor: number): void;
    /** Feed the next visible bar, centred at media-px `x`. */
    push(x: number, bar: Bar): void;
    /** Close the last column. */
    end(): void;
}
/**
 * Build a `LodColumns`. A closure rather than a class: its state is some thirty
 * numbers and references, and as locals they cost the bundle a letter each.
 */
export declare function createLodColumns(emit: (x: number, bar: Bar) => void): LodColumns;
export {};
