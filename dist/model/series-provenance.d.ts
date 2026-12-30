import type { BarConfirmationOptions, SeriesApi, SeriesDataState, SeriesUpdateOptions } from './series.js';
/** Reject malformed metadata before the data layer can accept any bars. */
export declare function validateSeriesOptions(options: BarConfirmationOptions | undefined, update?: boolean): void;
/** Revisions belong to the source series, independently of the shared time axis. */
export declare class SeriesProvenance {
    private _state;
    private _tailTime;
    constructor(sourceId: number);
    snapshot(): SeriesDataState;
    record(change: SeriesDataState['change'], tailTime: number | undefined, options?: SeriesUpdateOptions): void;
    contextChanged(): void;
}
export declare function bindSeriesProvenance(series: SeriesApi, state: SeriesProvenance): void;
/** Replay snapshots native confirmation without requiring a new public series method. */
export declare function seriesConfirmation(series: SeriesApi): BarConfirmationOptions | undefined;
