/**
 * Series markers (ARCHITECTURE.md §8.1): buy/sell signals and shapes anchored
 * to bars. Visible-range culled, per-bar stacked, four discrete sizes.
 *
 * Markers that carry text and sit above or below the bar (or on a pane edge)
 * are laid out in lanes: a label is wider than a bar, so on a whipsaw the
 * signals on neighbouring bars landed on each other. Each one is pushed
 * outward just past any earlier one on its side whose box it overlaps, and
 * one that overlaps nothing stays where it always was. A label moves at most
 * a few of its own heights: where labels outnumber the room, as at a wide
 * zoom, the rest overlap on their bars rather than stack out of the pane.
 */
import type { Bar } from '../model/bar.js';
import type { SeriesId } from '../model/data-layer.js';
import type { PriceScale } from '../scale/price-scale.js';
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
/**
 * `labelUp` / `labelDown` are text plates with a tail, for named signals ("Buy",
 * "Sell") rather than bare glyphs. The tail points *at* the anchor price and the
 * body sits clear of it: `labelUp`'s tail points up so its body hangs below the
 * anchor, `labelDown` is the mirror. Both require `text`.
 */
export type MarkerShape = 'arrowUp' | 'arrowDown' | 'circle' | 'square' | 'triangleUp' | 'triangleDown' | 'diamond' | 'flag' | 'text' | 'labelUp' | 'labelDown' | 'cross' | 'xcross';
/**
 * `paneTop` and `paneBottom` pin the glyph to the edge of the plot rather than
 * to a price, so a squeeze dot or a session flag sits in a fixed row whatever
 * the scale does. They need no bar under them and no `price`.
 */
export type MarkerPosition = 'aboveBar' | 'belowBar' | 'inBar' | 'atPrice' | 'paneTop' | 'paneBottom';
export type MarkerSize = 'tiny' | 'small' | 'medium' | 'big';
export interface SeriesMarker {
    time: number;
    position: MarkerPosition;
    price?: number;
    shape: MarkerShape;
    size: MarkerSize;
    color: string;
    text?: string;
    /** Overrides marker-matching text or contrasting label text without changing the glyph fill. */
    textColor?: string;
    /** Positive finite CSS pixels. Defaults to max(9, the size preset), independently of bar spacing. */
    fontSize?: number;
    /** CSS font-family list. Defaults to system-ui, sans-serif. */
    fontFamily?: string;
    /** Label plates default to semibold; other marker text defaults to normal. */
    bold?: boolean;
    italic?: boolean;
    /** Multiline row alignment inside the centered text block. Defaults to center. */
    textAlign?: 'left' | 'center' | 'right';
    id?: string;
}
/** Base glyph size in CSS px for a marker size preset. */
export declare function markerSizePx(size: MarkerSize): number;
/** Effective glyph px, clamped so it never exceeds the current bar spacing. */
export declare function effectiveMarkerPx(size: MarkerSize, barSpacing: number): number;
export declare function drawShape(ctx: CanvasRenderingContext2D, shape: MarkerShape, cx: number, cy: number, px: number, color: string): void;
/**
 * A signal label: rounded plate, contrasting text, and a tail that points at
 * `anchorY`. All coordinates are bitmap px: the caller has already applied dpr.
 * `up` puts the tail on the top edge and the body below the anchor.
 *
 * `text` may carry `\n`: the plate widens to the longest row and grows
 * downward-and-upward about its own centre, so it stays centred on `cx` and the
 * tail keeps meeting the anchor price.
 */
export declare function drawLabel(ctx: CanvasRenderingContext2D, up: boolean, cx: number, anchorY: number, text: string, color: string, fontPx: number): void;
export declare class SeriesMarkers implements IPrimitive {
    private readonly _seriesId;
    private readonly _fallbackBars;
    private readonly _priceScale;
    private _markers;
    private _host;
    private _lastPositions;
    /** The widest row of each text mark measured so far, for this marker set and `_widthDpr`. */
    private _widths;
    private _widthDpr;
    /** The same widths by font and string, kept across marker sets. */
    private readonly _fontWidths;
    private _anyStyled;
    /**
     * @param seriesId The series whose pane and price scale the marks live on.
     * @param fallbackBars Bars to position against where that series has none.
     *
     * The second argument exists because a marker's series decides *where* it is
     * drawn while the bar under it decides *how high*, and those are not always
     * the same row of data. An indicator that draws one line in an uptrend and
     * another in a downtrend has a gap in each, and a mark that lands in a gap
     * had no bar to measure from and was dropped without a word. The caller
     * passes the instrument's own bars, which have no gaps.
     */
    constructor(seriesId: SeriesId, fallbackBars?: () => readonly Bar[], priceScale?: () => PriceScale);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    setMarkers(markers: readonly SeriesMarker[]): void;
    /**
     * The widest row of a mark's text in its own font, measured only for marks a
     * paint lays out, never the whole history. A study sets its marks again on
     * every recompute, with new objects and the same few strings, so a width is
     * also kept by font and string: setting the font is the costly part.
     */
    private _textWidth;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number): PrimitiveHit | null;
}
