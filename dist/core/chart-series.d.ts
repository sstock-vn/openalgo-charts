import type { Chart } from './chart.js';
import { type AddSeriesOptions } from './chart-types.js';
import type { PreservedScaleFormats } from './chart-state.js';
import type { Pane } from './pane.js';
import type { PriceScale } from '../scale/price-scale.js';
import { type SeriesApi, type BarConfirmationOptions, type SeriesUpdateOptions } from '../model/series.js';
import { type SeriesType } from '../model/chart-type-registry.js';
import { type SeriesTransformRun, type SeriesTransformSpec } from '../model/series-transform.js';
import type { Bar } from '../model/bar.js';
/**
 * The slice of the chart series creation and the data paths read, write and
 * drive. The chart itself is the host: each member carries the name and the
 * type of the chart's own, so the moved code reads as it did in chart.ts, and
 * a member the chart renames or retypes fails to compile here. The writable
 * fields are the chart's own, assigned here.
 */
export interface SeriesHost {
    readonly _panes: Chart['_panes'];
    readonly _dataLayer: Chart['_dataLayer'];
    readonly _timeScale: Chart['_timeScale'];
    readonly _seriesProvenance: Chart['_seriesProvenance'];
    readonly _seriesRecords: Chart['_seriesRecords'];
    readonly _seriesOwners: Chart['_seriesOwners'];
    readonly _firstDataId: Chart['_firstDataId'];
    readonly _priceFormatter: Chart['_priceFormatter'];
    readonly _sourceAbove: Chart['_sourceAbove'];
    readonly _width: Chart['_width'];
    readonly _leftAxisWidth: Chart['_leftAxisWidth'];
    readonly _rightAxisWidth: Chart['_rightAxisWidth'];
    readonly _axisChrome: Chart['_axisChrome'];
    _primary: Chart['_primary'];
    _firstPane: Chart['_firstPane'];
    _hasFitContent: Chart['_hasFitContent'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _layout: Chart['_layout'];
    readonly _scales: Chart['_scales'];
    readonly _studies: Chart['_studies'];
    readonly _primitives: Chart['_primitives'];
    readonly _motion: Chart['_motion'];
    _primaryIndex: Chart['_primaryIndex'];
    _bottomPaneIndex: Chart['_bottomPaneIndex'];
    _mutateTimeScale: Chart['_mutateTimeScale'];
    _fitDefaultView: Chart['_fitDefaultView'];
    _updateAccessibleSummary: Chart['_updateAccessibleSummary'];
    seriesType: Chart['seriesType'];
    invalidate: Chart['invalidate'];
    _emit: Chart['_emit'];
}
/** A transformed series: the choice as set, and the run holding its source bars. */
interface Transformed {
    readonly spec: SeriesTransformSpec;
    readonly run: SeriesTransformRun;
}
/**
 * The chart's side of a series transform: turning one on or off, and forming
 * the elements again on a tick (chart-series-transform.ts). The first
 * `registerSeriesTransform` installs it, and until something is registered no
 * series can hold a transform, so a chart-only import, which registers
 * nothing, carries none of it.
 */
interface TransformRuns {
    set(series: ChartSeries, api: SeriesApi, spec: SeriesTransformSpec | null, notify: boolean): boolean;
    tick(series: ChartSeries, dataId: number, run: SeriesTransformRun, bar: Bar, options: SeriesUpdateOptions | undefined, owner: {
        readonly pane: Pane;
    }): void;
}
/** Called by `registerSeriesTransform`. */
export declare function installTransformRuns(runs: TransformRuns): void;
export declare class ChartSeries {
    readonly _host: SeriesHost;
    /** Transformed series by data id. */
    readonly _transforms: Map<number, Transformed>;
    constructor(host: SeriesHost);
    _setSeriesType(series: SeriesApi, type: SeriesType, notify: boolean): boolean;
    /** The work of `Chart.setSeriesTransform`, which carries the documented contract. */
    _setSeriesTransform(series: SeriesApi, spec: SeriesTransformSpec | null, notify: boolean): boolean;
    /** The transform a live series was given, as a detached spec; null for none or a handle not on this chart. */
    _seriesTransform(series: SeriesApi): SeriesTransformSpec | null;
    /** A data id's transform spec, for the saved state. */
    _transformOf(dataId: number): SeriesTransformSpec | undefined;
    /**
     * The host's bars behind a transformed series and the source bar each drawn
     * element was completed on (null when they are one to one), or null for a
     * series drawn as given. What a study on the underlying bars computes on.
     */
    _underlying(dataId: number | null): {
        bars: readonly Bar[];
        sourceIndex: readonly number[] | null;
    } | null;
    /** A run for a spec, and a detached copy of it to keep. The transform refuses an option it does not take. */
    _newTransform(spec: SeriesTransformSpec): Transformed;
    /**
     * `claimPrimary` is false for series the chart creates on a caller's behalf
     * (indicator plots), so an indicator's line never becomes the price series
     * that drives the magnet crosshair and the OHLC legend.
     */
    _createSeries(type: SeriesType, options: AddSeriesOptions, claimPrimary: boolean, preservedFormats?: PreservedScaleFormats): SeriesApi;
    _applySeriesPriceFormat(scale: PriceScale, pf: AddSeriesOptions['priceFormat'], preserveFormat?: boolean): void;
    /**
     * Push a series' `precision` override onto the price scale it maps to.
     *
     * It rides the scale's *formatter* rather than `minMove` because minMove also
     * drives `snapToTick`: precision 0 would start snapping every price to whole
     * numbers. Going through the formatter covers the axis ticks, the last-value
     * tag, the crosshair label and the drawing-tool labels at once, since they all
     * call `priceScale.format`. Clearing it restores the chart-wide formatter.
     */
    _applyPrecision(scale: PriceScale, precision: number | undefined): void;
    /**
     * What every pane shares and a data write can move: the shared index (its
     * length and the times at either end) and the time scale's window. A write
     * that leaves all of it as it was changes the panes holding what it wrote,
     * and no other pane has anything new to show.
     */
    _sharedAxis(): number[];
    /**
     * Ask for the repaint a write to `panes` needs, given `before` from
     * `_sharedAxis`. Each of those panes repaints at `Full`, so its scales
     * re-measure, and the panes reading the wall clock repaint at `Light` (see
     * `_clockedPanes`). Every pane repaints instead when the write moved the
     * shared index or the time scale: each pane's x positions and the time axis
     * follow them.
     */
    _invalidateWrite(panes: Iterable<Pane>, before: readonly number[]): void;
    /**
     * The panes that read the wall clock as they paint: the bottom one for the
     * corner clock, and each pane with a price series for the countdown in its
     * last-price tag. Neither reading has a timer. While every write repainted
     * every pane, the writes were what kept them moving, so a write still
     * repaints these panes while the readings are on.
     */
    private _clockedPanes;
    /** Apply one live bar; auto-scroll only on a genuine right-edge append. */
    private _updateBar;
    _setData(dataId: number, bars: readonly Bar[], options: BarConfirmationOptions | undefined, owner: {
        readonly pane: Pane;
        readonly indicatorOwned: boolean;
    }): void;
    /** History paging: merge older bars, preserving the viewport (§4.2). */
    private _prependData;
}
export {};
