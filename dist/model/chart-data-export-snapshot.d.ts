import type { Chart } from '../core/chart.js';
import type { ChartDataColumn, ChartDataCsvOptions, ChartDataCsvRange, ChartDataProjectionContext } from './chart-data-export-types.js';
export declare const withinCsvRange: (time: number, range: ChartDataCsvRange) => boolean;
export interface CsvSnapshotColumn {
    meta: ChartDataColumn;
    values: (number | undefined)[];
    offset: number;
}
export interface CsvSnapshot {
    times: number[];
    columns: CsvSnapshotColumn[];
    context: Readonly<ChartDataProjectionContext>;
}
export declare function captureCsvSnapshot(chart: Chart, selection: boolean | string[], alignment: 'source' | 'display', range: ChartDataCsvRange, requestedComparisons: ChartDataCsvOptions['comparisons']): CsvSnapshot;
