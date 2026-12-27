import type { ChartDataCsvOptions } from '../index.js';
import type { WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
/**
 * Capture the offered studies and viewport once; the caller guards the source
 * at download. The bounds are a date and a time on the chart's clock, as in
 * the go-to panel: the axis the user reads is labelled in that zone, and the
 * export itself takes UTC seconds, which nobody reads or types.
 */
export declare function openChartDataExportDialog(ctx: WidgetContext, anchor: HTMLElement, onDownload: (options: ChartDataCsvOptions) => void): PanelHandle;
