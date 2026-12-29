import type { Chart } from './chart.js';
import type { ChartOptions } from './chart-types.js';
import type { PriceAxisSlot } from '../model/price-axis-layout.js';
import type { PrimitiveHit } from '../primitives/primitive.js';
/** PaneLegend's own defaults, restated so a pane can be reset to them. */
export declare const DEFAULT_LEGEND_TOP = 6;
/**
 * The slice of the chart the legend rows read and drive. The chart itself is
 * the host: each member carries the name and the type of the chart's own, so
 * the moved code reads as it did in chart.ts, and a member the chart renames
 * or retypes fails to compile here.
 */
export interface LegendsHost {
    readonly _panes: Chart['_panes'];
    readonly _primaryPane: Chart['_primaryPane'];
    readonly _indicators: Chart['_indicators'];
    readonly _legends: Chart['_legends'];
    readonly _studyLegends: Chart['_studyLegends'];
    readonly _legendActions: Chart['_legendActions'];
    readonly _collapsed: Chart['_collapsed'];
    readonly _axisChrome: Chart['_axisChrome'];
    readonly _navigation: Chart['_navigation'];
    readonly _movablePrimaryPane: Chart['_movablePrimaryPane'];
    readonly _indicatorLegendCollapsed: Chart['_indicatorLegendCollapsed'];
    readonly _legendIconSize: Chart['_legendIconSize'];
    readonly _leftAxisWidth: Chart['_leftAxisWidth'];
    readonly _timeNav: Chart['_timeNav'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _primitives: Chart['_primitives'];
    readonly _layout: Chart['_layout'];
    _primaryIndex: Chart['_primaryIndex'];
    _runShortcut: Chart['_runShortcut'];
    addPrimitive: Chart['addPrimitive'];
    removePrimitive: Chart['removePrimitive'];
    setIndicatorLegendCollapsed: Chart['setIndicatorLegendCollapsed'];
    removeIndicator: Chart['removeIndicator'];
    removePane: Chart['removePane'];
    setPriceAxisAutoFit: Chart['setPriceAxisAutoFit'];
    setPriceAxisOptions: Chart['setPriceAxisOptions'];
    movePane: Chart['movePane'];
    setPaneCollapsed: Chart['setPaneCollapsed'];
    paneCollapsed: Chart['paneCollapsed'];
    maximizePane: Chart['maximizePane'];
    invalidate: Chart['invalidate'];
    on: Chart['on'];
    _emit: Chart['_emit'];
}
export declare class ChartLegends {
    private readonly _host;
    private _indicatorLegendToggle;
    private _indicatorLegendRow;
    /** The buttons of the pane under the pointer; made the first time a pane is pointed at. */
    private _controls;
    private _corner;
    /** The pointer is over the pane holding `_controls`, or over this axis of it. */
    private _pointed;
    private _pointedAxis;
    /** Where indicator legend rows start inside a pane (see `legendOffset`). */
    readonly _legendOffset: {
        top: number;
        left: number;
    };
    /** Whether the fold row is drawn, and the host's wording of it (`indicatorLegendToggle`, `indicatorLegendLabel`). */
    private _foldRow;
    private _foldLabel;
    /** No legend row paints: a measure is live under `legendHiddenWhileMeasuring`. Panes read it on every frame. */
    _hidden: boolean;
    /** The construction options this stack owns, read once from the chart's constructor. */
    _configure(options: Pick<ChartOptions, 'legendOffset' | 'indicatorLegendToggle' | 'indicatorLegendLabel' | 'legendHiddenWhileMeasuring' | 'paneControls'>): void;
    constructor(host: LegendsHost);
    _syncLegendPanes(): void;
    /**
     * Renumber legend rows per pane in insertion order, so removing one closes
     * the gap instead of leaving a hole where it used to sit.
     */
    _restackLegends(): void;
    /**
     * Apply `legendOffset` to the price pane wherever it sits, and to the pane
     * maximized over it while it is hidden, rather than to a fixed index.
     *
     * The offset describes the corner a host covers with its own readout of the
     * price: a symbol line, an OHLC row. That readout belongs to the price pane,
     * so it moves with it when the pane is moved below its studies. Maximizing a
     * study pane hides the price pane, and the maximized pane then renders in
     * the corner the host overlay covers; pinning the offset to one index left
     * it drawing its legend straight through the host's readout.
     *
     * Host-added legend rows are left alone: the host positions its own.
     */
    private _syncLegendOffsets;
    /**
     * Route a pane-legend button press. Ids look like `indicator:<instanceId>::close`.
     * Returns true when the id was ours and was handled.
     */
    _handleLegendAction(externalId: string): boolean;
    /** What a pane's button does, on a study's row and in the pane's corner alike; false for any other action. */
    private _paneAction;
    /**
     * The chart's own control at a point, by its id: the ones that act on a
     * press of their own, which starts neither a pan nor an axis drag.
     */
    _chromeHit(paneIndex: number, x: number, y: number): string | null;
    private _controlHit;
    /**
     * The pointer is over a pane's plot, over one of its price axes, or over
     * neither (null). Returns the axis button under it: an axis is outside the
     * plot, so nothing else hit-tests there.
     */
    _point(at: {
        paneIndex: number;
        axis: PriceAxisSlot | null | undefined;
        plotX: number;
        y: number;
    } | null): PrimitiveHit | null;
    private _controlsState;
    /** One of those buttons, pressed. */
    private _runControl;
}
