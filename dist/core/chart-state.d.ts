import type { Chart } from './chart.js';
import type { Pane } from './pane.js';
import type { PriceScaleId } from '../model/series.js';
import { type ChartState, type RestoreReport, type ChartRestoreOptions } from '../model/chart-state.js';
import type { ChartSettingsState } from '../model/chart-settings.js';
export type PreservedScaleFormats = ReadonlyMap<Pane, ReadonlySet<PriceScaleId>>;
/**
 * The slice of the chart a capture and a restore read, write and drive. The
 * chart itself is the host: each member carries the name and the type of the
 * chart's own, so the moved code reads as it did in chart.ts, and a member the
 * chart renames or retypes fails to compile here. The writable fields are the
 * chart's own, assigned here.
 */
export interface PersistenceHost {
    readonly _panes: Chart['_panes'];
    readonly _indicators: Chart['_indicators'];
    readonly _indicatorRanges: Chart['_indicatorRanges'];
    readonly _ownedScaleRanges: Chart['_ownedScaleRanges'];
    readonly _collapsed: Chart['_collapsed'];
    readonly _timezone: Chart['_timezone'];
    readonly _timeScale: Chart['_timeScale'];
    readonly _dataLayer: Chart['_dataLayer'];
    readonly _tradingSettings: Chart['_tradingSettings'];
    readonly _axisChrome: Chart['_axisChrome'];
    readonly _movablePrimaryPane: Chart['_movablePrimaryPane'];
    readonly _indicatorReservedIds: Chart['_indicatorReservedIds'];
    readonly _indicatorRefreshes: Chart['_indicatorRefreshes'];
    readonly _primaryPane: Chart['_primaryPane'];
    _crosshairMode: Chart['_crosshairMode'];
    _crosshairSnapToBar: Chart['_crosshairSnapToBar'];
    _priceOnlyAutoScale: Chart['_priceOnlyAutoScale'];
    _indicatorLegendCollapsed: Chart['_indicatorLegendCollapsed'];
    _sourceAbove: Chart['_sourceAbove'];
    _drawingState: Chart['_drawingState'];
    _alertState: Chart['_alertState'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _legendStack: Chart['_legendStack'];
    readonly _layout: Chart['_layout'];
    readonly _primitives: Chart['_primitives'];
    readonly _studies: Chart['_studies'];
    readonly _scales: Chart['_scales'];
    _primaryIndex: Chart['_primaryIndex'];
    getVisibleLogicalRange: Chart['getVisibleLogicalRange'];
    setVisibleLogicalRange: Chart['setVisibleLogicalRange'];
    navigationOptions: Chart['navigationOptions'];
    readonly _input: Chart['_input'];
    readonly _series: Chart['_series'];
    gridOptions: Chart['gridOptions'];
    setGridOptions: Chart['setGridOptions'];
    canvasOptions: Chart['canvasOptions'];
    setCanvasOptions: Chart['setCanvasOptions'];
    statusLineOptions: Chart['statusLineOptions'];
    setStatusLineOptions: Chart['setStatusLineOptions'];
    watermarkOptions: Chart['watermarkOptions'];
    setWatermarkOptions: Chart['setWatermarkOptions'];
    setTradingSettings: Chart['setTradingSettings'];
    setAxisChromeOptions: Chart['setAxisChromeOptions'];
    eventOptions: Chart['eventOptions'];
    setEventOptions: Chart['setEventOptions'];
    setTimezone: Chart['setTimezone'];
    _reserveAlertStudyIds: Chart['_reserveAlertStudyIds'];
    _emit: Chart['_emit'];
    _withinLayoutChange: Chart['_withinLayoutChange'];
    _mutateTimeScale: Chart['_mutateTimeScale'];
    invalidate: Chart['invalidate'];
    _emitViewportIfMoved: Chart['_emitViewportIfMoved'];
    setPrimaryPaneIndex: Chart['setPrimaryPaneIndex'];
    _indicatorHost: Chart['_indicatorHost'];
    removePane: Chart['removePane'];
}
export declare class ChartPersistence {
    private readonly _host;
    private _restoreGeneration;
    /** Set while a refused restore lays the chart's own state back on. */
    private _undoing;
    constructor(host: PersistenceHost);
    /** The work of `Chart.getState`, which carries the documented contract. */
    getState(): ChartState & ChartSettingsState & {
        timezone: string;
    };
    /** The work of `Chart.restoreState`, which carries the documented contract. */
    restoreState(state: unknown, options?: ChartRestoreOptions): RestoreReport;
    /**
     * `_restoreState` inside the brackets a restore runs in. A study that throws
     * as it is rebuilt, in its constructor or its first calculation, is the one
     * failure no check before can see, and it comes once the studies it replaces
     * are gone. So the chart's own state is taken first and laid back on, and
     * the restore is refused with the study's reason. The state it lays back is
     * restored once: a failure there throws, as any restore did before.
     */
    private _layOrUndo;
    private _restoreState;
}
