import type { Chart } from '../core/chart.js';
import type { ChartDataCsvOptions } from './chart-data-export-types.js';
export type { ChartDataCsvRange, ChartDataColumn, ChartDataProjectionContext, ChartDataCsvFormatters, ChartDataCsvOptions, } from './chart-data-export-types.js';
/**
 * CSV with UTC seconds, unrounded OHLC/volume/OI, study values and aligned comparison closes.
 * Reads only installed primary rows, so replay exposes only its revealed prefix.
 * Missing or nonfinite values are blank. Source alignment precedes visual offsets;
 * display alignment shifts selected plots, expanding candle plots into OHLC fields.
 * Primary and comparison cells remain on installed primary positions in both modes.
 * Formatter text is escaped and protected against spreadsheet formula execution.
 * Does not fetch data, include trading state or initiate a browser download.
 */
export declare function exportChartDataCsv(chart: Chart, options?: ChartDataCsvOptions): string;
