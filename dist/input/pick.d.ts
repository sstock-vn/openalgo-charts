/**
 * Interactive value capture (ARCHITECTURE.md §7). A settings input that names a
 * price or a time is declarative and the host renders it, but the *value* can
 * come from pointing at the chart, and only the engine knows what is under the
 * cursor. So the host arms a pick ("the user is now choosing a price"), the next
 * click on the plot answers with one, and the pick disarms itself.
 *
 * Built on the `click` event the draw tier's placement mode already resolves
 * anchors from, rather than a second capture path: same pane resolution, same
 * on-demand autoscale, same payload.
 *
 * Placement mode is deliberately *not* armed while picking. A pick wants panning
 * left alone (scroll back to the bar you mean, then click it), and a drag emits
 * no click outside placement mode, so panning cannot answer the pick by
 * accident. It also keeps a pick from cancelling an active drawing tool.
 */
import type { PriceScaleId } from '../model/series.js';
export type PickKind = 'price' | 'time';
/**
 * What a `'point'` pick answers: the bar time and the price under one click.
 * One capture rather than a time pick and a price pick in turn, so a study
 * input pairing the two is never written half from one click and half from
 * another.
 */
export interface PickPoint {
    time: number;
    price: number;
}
/** Cancel a capture, or inspect whether this invocation still owns it. */
export interface PickHandle {
    (): void;
    readonly active: () => boolean;
}
/** Optional target for Chart.beginPick. Times remain absolute UTC seconds. */
export interface PickOptions {
    paneIndex?: number;
    priceScaleId?: PriceScaleId;
}
/**
 * The slice of the chart a pick needs. Structural, so `Chart` satisfies it with
 * nothing to cast and this module never imports the core (which imports this).
 */
export interface PickHost {
    on(event: string, cb: (payload: unknown) => void): () => void;
    emit(event: string, payload: unknown): void;
    readonly dataLayer: {
        timeToIndexFloat(time: number): number;
        indexToTime(index: number): number | undefined;
    };
}
/** @internal Cancel before a context or interaction changes ownership. */
export declare function cancelPick(host: PickHost): void;
/**
 * Arm the next plot click to resolve to a price, a bar time, or both as a
 * `'point'` ({@link PickPoint}), and hand it to `cb`. Returns a cancel
 * function; calling it (or arming another pick on the same chart) disarms
 * without calling back. The chart emits `pick:start`
 * (`{ kind }`) and `pick:end` (`{ kind, value }`, `value` null when cancelled)
 * so a host can show its own cursor or hint while the pick is live.
 *
 * A time is snapped to the bar the click landed on, because a time between two
 * bars matches no bar and anything anchored to it would never line up. Clicking
 * past the last bar keeps the projected time, which is what a pick in the empty
 * right-hand space means.
 */
export declare function beginPick(host: PickHost, kind: 'point', cb: (value: PickPoint) => void): PickHandle;
export declare function beginPick(host: PickHost, kind: PickKind, cb: (value: number) => void): PickHandle;
/** @internal Chart supplies measured plot bounds and its selected scale. */
export declare function beginPickResolved(host: PickHost, kind: PickKind | 'point', cb: (value: number | PickPoint) => void, resolve?: (payload: unknown) => number | PickPoint | null): PickHandle;
