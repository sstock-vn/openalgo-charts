/**
 * How a running study writes its plots (ARCHITECTURE.md §8): each plot series
 * gets only the points that moved since the last pass, in place.
 *
 * A study recomputes on every frame that carries a tick, and used to hand each
 * plot its whole history through `setData`: a new point per bar, a new bar per
 * point, a sort, and a re-merge of the chart's time index, per plot per tick.
 * A plot's times are the source's own, though, and a tick moves the value of
 * the forming bar and perhaps opens one more. So each plot keeps a record of
 * what its series holds, and a pass whose bars begin with the times the last
 * pass wrote sends the few points that differ through `update`. Anything else
 * (new history, a gap filled, a plot the pass before did not write, more than
 * `IN_PLACE` moved points, which new settings usually are) is a whole write
 * through `setData`, as before.
 *
 * The record is never output. Every pass computes every point afresh, colours
 * included, and compares it with the record, so the forming bar is written
 * whenever it moved and nothing a reader sees comes from the record (CLAUDE.md,
 * never cache the forming bar). A pass that stops part way leaves its records
 * stamped with the pass before, and the next pass writes those plots whole.
 * The record describes the series only while the study is its one writer,
 * which is why `IndicatorApi.series` hands a plot out for styling alone.
 */
import type { Bar } from './bar.js';
import type { SeriesApi } from './series.js';
import { type IndicatorPlot, type IndicatorSettings, type IndicatorValues } from './indicator-registry.js';
type Settings = Readonly<IndicatorSettings>;
export declare class PlotWrites {
    /** Times of the bars the last pass wrote. */
    private readonly _times;
    /**
     * Whether those times rise strictly. A point written in place is found by
     * its time, which names one point only while there is one bar per time, in
     * order; a chart's source always is, and anything else is written whole.
     */
    private _ordered;
    /** How many of them the current pass kept, or -1 when its bars rewrote them. */
    private _kept;
    private _pass;
    private readonly _records;
    /**
     * Start a pass over `bars`. The last pass's records stay comparable only
     * when these bars begin with the times it wrote: the same bars with a moved
     * tail, or the same with new ones appended.
     */
    begin(bars: readonly Bar[]): void;
    /** Empty a plot's series; its next write is whole. */
    clear(series: SeriesApi): void;
    /** Write a value plot: one point per bar, coloured by `colorParts` or `colorBy`. */
    writeValues(series: SeriesApi, plot: IndicatorPlot, col: IndicatorValues[string] | undefined, bars: readonly Bar[], values: IndicatorValues, settings: Settings): void;
    /**
     * Write a candle plot from four columns. Validated here rather than at
     * registration: a descriptor declares column *names*, and whether `calc`
     * actually returns them is only knowable once it has run, which is inside
     * the constructor, so a wrong name still throws out of `addIndicator`
     * instead of drawing an empty pane.
     */
    writeCandles(series: SeriesApi, plot: IndicatorPlot, ohlc: NonNullable<IndicatorPlot['ohlc']>, bars: readonly Bar[], values: IndicatorValues, settings: Settings, indicatorId: string): void;
    /**
     * A plot's record and how many of its points this pass may compare with:
     * all of them when the last pass wrote it and this pass kept those times,
     * otherwise none (-1), and the record starts over.
     */
    private _claim;
    private _commit;
}
export {};
