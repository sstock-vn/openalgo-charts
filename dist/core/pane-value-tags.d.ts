/**
 * What each series writes on its price axis after it paints: the instrument's
 * last price (its line and its tag) and every other series' value.
 */
import type { Bar } from '../model/bar.js';
/**
 * The fields of a series' style a tag reads. Spelled out here rather than
 * imported, so this module stays a leaf: the style and scale modules reach
 * back into the pane that imports it.
 */
interface TagStyle {
    color?: unknown;
    upColor?: unknown;
    downColor?: unknown;
    closeColor?: unknown;
    lastValueVisible?: boolean;
    priceLineVisible?: boolean;
}
interface TagSeries<S> {
    style: TagStyle;
    scaleId: S;
}
/** The instrument's last bar, for the last-price line and its axis tag. */
export interface LastPriceEntry {
    close: number;
    up: boolean;
    showLine: boolean;
    showTag: boolean;
}
/** Another series' last value, tagged on the strip its scale is drawn in. */
export interface ValueTag<S = string> {
    price: number;
    color: string;
    scaleId: S;
}
/**
 * The tags one series contributes, and the instrument's last-price entry when
 * it is the instrument (else null). `onScreen` is the last bar on screen when
 * the scales read values there (`scales.valuesAt: 'visible'`): every other
 * series then tags that bar, coloured by it, as a reader scrolled back into
 * history reads the axis; the instrument keeps its line and tag at the latest
 * price and tags the bar on screen beside them, in the last-price colours
 * (`colors`) when its style names none, as its own tag does.
 */
export declare function seriesValueTags<S>(s: TagSeries<S>, instrument: boolean, latest: {
    bar: Bar;
} | null, onScreen: Bar | undefined, valueTags: ValueTag<S>[], colors: {
    up: string;
    down: string;
}): LastPriceEntry | null;
export {};
