/**
 * OpenAlgo REST adapter (ARCHITECTURE.md §10.0). The chart depends only on the
 * `DataFeed` interface; this is the only file that knows OpenAlgo's REST shape.
 *
 * History endpoint: POST `${baseUrl}/api/v1/history`.
 * Search endpoint: POST `${baseUrl}/api/v1/search`.
 * The request fields and interval mapping are pinned by offline adapter
 * fixtures. Response timestamps accept epoch seconds, epoch milliseconds,
 * offset-qualified timestamps and unqualified IST date/time strings.
 */
import type { Bar } from '../model/bar.js';
import type { BarsRequest, DataFeed, SymbolMatch, SymbolSearchRequest } from './types.js';
export interface OpenAlgoConfig {
    baseUrl: string;
    apiKey: string;
    /** Injectable fetch (defaults to global fetch); lets the adapter be tested offline. */
    fetchImpl?: typeof fetch;
    /**
     * Instrument capability from host metadata. Explicit false omits the API's
     * placeholder OI column before it can become a misleading cash reading.
     * Missing/unknown capability preserves finite observations, including zero.
     */
    hasOpenInterest?(request: Readonly<BarsRequest>): boolean | undefined;
}
interface HistoryRow {
    timestamp?: number | string;
    time?: number | string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume?: number;
    /** Present on a derivatives response; the platform always sends the column. */
    oi?: number;
}
interface HistoryResponse {
    status?: string;
    message?: string;
    data?: HistoryRow[];
}
/** Pure: coerce a row timestamp (epoch s / epoch ms / IST string) to UTC seconds. */
export declare function rowTimeToUtcSeconds(value: number | string): number;
/** Pure: map an OpenAlgo history response into sorted internal bars. */
export declare function mapHistoryResponse(json: HistoryResponse, hasOpenInterest?: boolean): Bar[];
export declare class OpenAlgoDataFeed implements DataFeed {
    private readonly _config;
    private readonly _fetch;
    constructor(config: OpenAlgoConfig);
    getBars(req: BarsRequest): Promise<Bar[]>;
    /** Instruments matching `request.query` on every exchange, in the order the platform ranks them. */
    searchSymbols(request: SymbolSearchRequest): Promise<SymbolMatch[]>;
}
export {};
