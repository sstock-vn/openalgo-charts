import type { ChartDataCsvOptions, ChartDataCsvRange } from './chart-data-export-types.js';
import { type CsvSnapshot } from './chart-data-export-snapshot.js';
export interface CsvRow {
    time: number | null;
    logicalIndex?: number;
    origin?: 'axis' | 'interpolated' | 'projected' | 'unknown';
    values: (number | undefined)[];
}
export declare function alignCsvRows(snapshot: CsvSnapshot, alignment: 'source' | 'display', range: ChartDataCsvRange, projectTime: ChartDataCsvOptions['projectTime']): CsvRow[];
