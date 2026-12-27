import { type Chart, type ChartRestoreOptions, type IndicatorState, type PaneState } from '../index.js';
import { type IndicatorTemplateInput, type IndicatorTemplatePayload } from './documents.js';
import { type IndicatorTemplateMode } from './templates.js';
export interface IndicatorTemplateApplyOptions {
    /** Copy isolates non-primary main-pane scales; share keeps existing destination settings. */
    scalePolicy?: 'copy' | 'share';
    /** Auto fits copied axes to current data or their fixed band; preserve retains saved views. */
    rangePolicy?: 'auto' | 'preserve';
}
export interface IndicatorTemplatePlan {
    indicators: IndicatorState[];
    panes?: PaneState[];
    /**
     * Slot of the price pane in `panes`, present only when the destination keeps
     * its price pane below a study pane. Forward it beside `panes` as the
     * restored state's `primaryPane` (a version 2 state), or the restore puts
     * the price pane back at the top and lays its settings on a study pane.
     */
    primaryPane?: number;
    /** Forward as restoreState's second argument to retain destination runtime formatters. */
    restoreOptions?: ChartRestoreOptions;
}
/**
 * Capture effective bindings and scale configuration, without data or runtime
 * callbacks. The template is written price pane first (see
 * `IndicatorTemplateLayout`), so a chart whose price pane sits below its
 * studies captures the same portable document as one whose price pane is on top.
 */
export declare function captureIndicatorTemplate(chart: Chart): IndicatorTemplatePayload;
/**
 * Plan a detached patch. The host owns restore, cancellation and recovery.
 *
 * The plan is in the destination's own slots, and keeps its price pane where
 * it is: a template's price pane is the destination's price pane, and its
 * study panes take the slots around it in order. When that slot is not 0 the
 * plan carries it as `primaryPane`, and lists the destination's panes.
 */
export declare function planIndicatorTemplateState(chart: Chart, incoming: IndicatorTemplateInput, mode: IndicatorTemplateMode, options?: IndicatorTemplateApplyOptions): IndicatorTemplatePlan;
