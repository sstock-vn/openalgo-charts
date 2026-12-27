/** Bound a request to every supplied lifetime, even when its provider ignores cancellation. */
export declare function runAbortable<T>(work: (signal: AbortSignal) => Promise<T> | T, signals: readonly (AbortSignal | undefined)[]): Promise<T>;
