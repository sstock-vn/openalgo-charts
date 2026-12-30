import type { IndicatorState } from '../index.js';
export type IndicatorTemplateMode = 'replace' | 'append';
/**
 * Validate and detach a study plan before the host changes a chart. Append keeps
 * current instance identities and places positive incoming pane groups after the
 * existing panes. Incoming pane zero is the price pane, which on the chart sits
 * at `primaryPaneIndex` (0 unless the host moved it below its studies); current
 * studies are in the chart's own slots. Dependency copies receive fresh
 * identities; legacy independent studies leave identity allocation to the chart.
 * Pass the chart's pane count as nextPaneIndex. This function creates no chart or UI.
 */
export declare function planIndicatorTemplate(current: IndicatorState[], incoming: IndicatorState[], mode: IndicatorTemplateMode, available: ReadonlySet<string>, nextPaneIndex: number, primaryPaneIndex?: number): IndicatorState[];
/**
 * What both planners refuse in the finished study list, with the same words:
 * one past the study limit, and any study the page has not registered.
 * Internal, shared with the layout planner.
 */
export declare function checkPlanned(planned: readonly IndicatorState[], available: ReadonlySet<string>): void;
/**
 * Chart slot to template slot. A template is written price pane first, pane 0,
 * and the other panes keep their order around it; `primary` is the chart's
 * price-pane slot. Internal, shared with the layout planner.
 */
export declare function toTemplatePane(slot: number, primary: number): number;
/** Template slot back to chart slot, the inverse of `toTemplatePane`. */
export declare function fromTemplatePane(slot: number, primary: number): number;
/** Internal copy identity allocator, shared by legacy graphs and rich layouts. */
export declare function remapTemplateIndicatorIds(previous: readonly IndicatorState[], additions: IndicatorState[]): Map<string, string>;
