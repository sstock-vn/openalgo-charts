import { type WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
/**
 * Open the dialog for the chart type in force. The caller checks
 * `boxChartType` first; asked on any other type it says so and opens nothing.
 */
export declare function openChartTypeSettings(ctx: WidgetContext, anchor?: HTMLElement): PanelHandle;
