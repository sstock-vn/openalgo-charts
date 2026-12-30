import type { ChartDataCsvFormatters } from './chart-data-export-types.js';
import type { CsvSnapshotColumn } from './chart-data-export-snapshot.js';
import type { CsvRow } from './chart-data-export-alignment.js';
export declare function serializeCsv(columns: CsvSnapshotColumn[], rows: CsvRow[], alignment: 'source' | 'display', formatters: ChartDataCsvFormatters): string;
