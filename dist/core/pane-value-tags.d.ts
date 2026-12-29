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
    tagName?: string;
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
    /** Whose value it is (`SeriesStyle.tagName`). */
    name: string | undefined;
    /** Whether it is the series' latest value, rather than the one of an earlier bar on screen. */
    latest: boolean;
}
/** How value tags other than the last price behave (`AxisChromeOptions.valueTags`). */
export interface ValueTagOptions {
    /**
     * Move tags whose values meet apart, so each study keeps its reading on the
     * axis, a little off its value where it has to be. Default false: the later
     * one is dropped. The last-price tag never moves.
     */
    stack?: boolean;
    /** Outline a tag whose value is not the latest (`scales.valuesAt: 'visible'`, scrolled back). Default false: filled. */
    outlinePast?: boolean;
    /** Name the instrument's symbol beside its last-price tag. Default false. Another series names its own (`tagName`). */
    symbol?: boolean;
    /** Colour a tag as its bar is painted (`Bar.color`, else its direction's colour). Default false: the series' colour. */
    pointColor?: boolean;
}
/**
 * The tags one series contributes, and the instrument's last-price entry when
 * it is the instrument (else null). `onScreen` is the last bar on screen when
 * the scales read values there (`scales.valuesAt: 'visible'`): every other
 * series then tags that bar, coloured by it, as a reader scrolled back into
 * history reads the axis; the instrument keeps its line and tag at the latest
 * price and tags the bar on screen beside them. `colors` stand in where a
 * style names none: the last-price ones, given for a pane's main series only. `pointColor` tags
 * a series in the colour of the bar read, where the bar carries one.
 */
export declare function seriesValueTags<S>(s: TagSeries<S>, instrument: boolean, latest: {
    bar: Bar;
} | null, onScreen: Bar | undefined, valueTags: ValueTag<S>[], colors: {
    up: string;
    down: string;
} | undefined, pointColor?: boolean): LastPriceEntry | null;
export {};
