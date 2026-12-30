import { type Bar, type ChartDataContext, type IndicatorCalcContext, type IndicatorDescriptor, type IndicatorRequestState, type IndicatorSettings, type IndicatorSnapshotRequest, type IndicatorValues } from '../index.js';
import { type RequestedAlignmentOptions } from './requested-context.js';
/** Source and settings visible to request selection and requested calculation. */
export interface RequestedIndicatorContext {
    bars: readonly Bar[];
    settings: Readonly<IndicatorSettings>;
    dataContext?: Readonly<ChartDataContext>;
    requestState?: Readonly<IndicatorRequestState>;
    calculation?: IndicatorCalcContext;
}
/** A requested expression with an instance-owned snapshot lifecycle. */
export interface RequestedIndicatorDescriptor extends Pick<IndicatorDescriptor, 'id' | 'name' | 'category' | 'placement' | 'inputs' | 'plots' | 'levels' | 'range'> {
    /** False refreshes on range/provider/data changes, not price-only source revisions. Default true. */
    refreshOnSourceUpdate?: boolean;
    /**
     * Select a complete history window, including expression warmup. null means
     * unsupported. The helper owns cancellation; signal is not a selector input.
     * Symbol, exchange, interval, variant and explicit asOf changes start a new
     * generation, and so does a change of the chart's own variant. A request that
     * names no `variant` asks in the chart's session and adjustment (see
     * `inheritedDataVariant`); naming one, `{}` included, overrides that.
     * Window changes refresh the complete selection without merging partial pages.
     */
    request(ctx: RequestedIndicatorContext): Omit<IndicatorSnapshotRequest, 'signal'> | null;
    /**
     * Calculate on copied, frozen requested bars before alignment. Each result at
     * i must depend only on requested observations through i. Return every plot's
     * named column with one value per requested bar. Nonfinite values become null.
     * Under asOf, only the known, confirmed prefix available by that cutoff is
     * supplied. Provider correctness for historical value versions remains required.
     */
    expression(bars: readonly Readonly<Bar>[], settings: Readonly<IndicatorSettings>, ctx: RequestedIndicatorContext): IndicatorValues;
    /** carry retains the latest eligible row, including null; missing emits a newly selected row only. */
    gaps?: RequestedAlignmentOptions['gaps'];
    /**
     * Strictly increasing finite availability query times, one per source bar.
     * Defaults to source opening times. Use an explicit final playhead time when
     * a forming source bar should observe requested data available after opening.
     */
    targetTimes?(ctx: RequestedIndicatorContext): readonly number[];
}
/**
 * Manage one requested snapshot per instance. Changes are observed through the
 * optional native request hooks, or through data notifications on older hosts.
 * There is at most one active request and one latest pending refresh. Provider,
 * source, history or market changes and backward replay cancel obsolete work.
 * Synchronous style reattachment retains pending work when its selection is
 * unchanged. Calculation performs no requests and never prealigns cached values.
 */
export declare function createRequestedIndicator(d: RequestedIndicatorDescriptor): IndicatorDescriptor;
