/**
 * The price-scale logic behind the chart-wide and one-axis setters: the patch
 * a pane receives from a chart-wide setting, promoting a pane to quoting the
 * instrument, whether a legacy side swap can move an axis, measuring one scale
 * on demand, and the state a menu raised over one price axis reads.
 *
 * Its own module because these are the rules that decide which scales a
 * setting reaches, and they read nothing of the chart beyond what
 * `ScalesHost` names. The chart reaches it through `Chart._scales`, and it
 * reaches the chart through `ScalesHost`. The chart-wide defaults, the
 * formatter and the set of panes that quote the instrument stay on Chart,
 * because the panes and the series read them too. `priceAxisState` stays
 * public on Chart as a delegate and carries the documented contract.
 * `movePriceAxis` keeps its body on Chart: the deprecation policy test holds
 * `priceAxisMoved` to be emitted only inside a method that carries the
 * deprecation tag, and a method here would carry none. Members the chart
 * calls are public on this internal class; no entry point exports the class
 * and the chart holds it in a private field, so none of it reaches the
 * published declarations.
 */
import type { Pane } from './pane.js';
import type { Chart, PriceAxisState } from './chart.js';
import type { PriceScaleOptions } from '../scale/price-scale.js';
import type { PriceScaleId } from '../model/series.js';
/**
 * The slice of the chart the price-scale logic reads. The chart itself is the
 * host: each member carries the name and the type of the chart's own, so the
 * moved code reads as it did in chart.ts, and a member the chart renames or
 * retypes fails to compile here.
 */
export interface ScalesHost {
    readonly _panes: Chart['_panes'];
    readonly _pricePanes: Chart['_pricePanes'];
    readonly _priceScaleOptions: Chart['_priceScaleOptions'];
    readonly _indicators: Chart['_indicators'];
    readonly _seriesRecords: Chart['_seriesRecords'];
    readonly _seriesOwners: Chart['_seriesOwners'];
    _renderContext: Chart['_renderContext'];
}
export declare class ChartScales {
    private readonly _host;
    constructor(host: ScalesHost);
    /**
     * A chart-wide price-scale patch as one pane should receive it.
     *
     * Every field in it describes the axis, except `minMove`, which describes the
     * **instrument**: it is the step the symbol trades in, 0.05 on an NSE equity.
     * A pane that plots something else is quoted in its own units, so handing it
     * that step is not a coarse answer but an answer to a different question. It
     * shipped as one: a host setting the instrument's 0.10 tick chart-wide made
     * `PriceScale.precision` report one decimal on *every* pane, so a William VIX
     * Fix reading 0.61 was labelled "0.6" and an RSI ladder read "70.0, 50.0,
     * 30.0". Withheld, those axes fall back to inferring precision from the range
     * they actually cover, which is the reading their own numbers imply.
     *
     * Only the chart-wide setters filter. An axis named outright
     * (`setPriceAxisOptions`, a series' `priceFormat`) is the caller saying what
     * that one axis quotes, and is obeyed.
     */
    _scalePatchFor(pane: Pane, patch: Partial<PriceScaleOptions>): Partial<PriceScaleOptions>;
    /**
     * Record that a pane quotes the instrument, and hand it the tick it was not
     * given while it did not.
     *
     * The primary pane is one from birth. Any other pane starts out an
     * indicator's, so a host adding a second symbol to a pane of its own has to
     * be able to promote one after the fact, or the comparison would lose the
     * tick-sized axis it has always had.
     */
    _claimPricePane(pane: Pane): void;
    priceAxisState(paneIndex: number, scaleId: PriceScaleId): PriceAxisState | null;
    _canMovePriceAxis(paneIndex: number, from: 'right' | 'left', to: 'right' | 'left'): boolean;
    /** Measure one scale on demand, the way `_ensureScaled` does for the pane's right one. */
    _ensureScaledFor(paneIndex: number, scaleId: PriceScaleId): void;
}
