import type { WorkspaceChartState, WorkspacePane } from '../workspace/index.js';
import type { LayoutTarget } from './layouts.js';
import type { Widget, WidgetChartState, WidgetRestoreReport, WidgetState } from './widget.js';
/** Where a layout keeps a chart's theme: one widget's layout and the chart grid's desk alike. Internal. */
export declare const THEME_SETTING = "widget.theme";
/**
 * Internal: a chart state as a layout keeps it, without the view or the alerts'
 * bookkeeping. A chart grid's target writes its charts the same way.
 */
export declare function layoutChartState(chart: WidgetChartState): WorkspaceChartState;
/**
 * A widget's state as a workspace pane, with `chart` as the caller keeps it:
 * a layout without the view, the chart grid's own desk with it. The widget
 * draws no separate volume series and no comparisons, so it saves neither
 * rather than claim a preference it cannot show. Internal, shared with the
 * chart grid.
 */
export declare function widgetPane(id: string, state: WidgetState, chart: WorkspaceChartState): WorkspacePane;
/**
 * Put a workspace pane on a widget, with the pane's theme when `withTheme`
 * (the chart grid gives every chart one theme itself). The pane carries the
 * rail's magnet and stay; the rest of the rail (pins, last tools) stays the
 * user's. Internal, shared with the chart grid.
 */
export declare function restorePane(widget: Widget, pane: WorkspacePane, withTheme: boolean): WidgetRestoreReport;
/**
 * A `LayoutTarget` for one widget: pass it to `createLayoutsController`. The
 * widget's own `workspaces` option builds one; a host driving its own menu
 * builds it here.
 */
export declare function widgetLayoutTarget(widget: Widget): LayoutTarget;
