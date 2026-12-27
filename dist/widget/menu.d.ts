import { type WidgetContext } from './context.js';
export interface MenuRow {
    label: string;
    /**
     * A chrome icon id for a glyph before the label. Once one row has a glyph,
     * every row keeps the column, so the labels share a left edge; an id the
     * registry does not carry leaves its slot empty. Since 2.5.10.
     */
    icon?: string | undefined;
    /** The glyph's stroke width in viewBox units (`IconSvgOptions.stroke`), for a row that pictures a width. Since 2.7.5. */
    iconStroke?: number | undefined;
    sub?: string | undefined;
    /** Shown at the right edge, for a chord. */
    key?: string | undefined;
    /** Makes the row one of a set of choices, true for the current one; a row without it is an action. */
    on?: boolean;
    /**
     * `'switch'`: an on/off row with a switch at its right edge, for a
     * standing preference ("Always..."); `on` is its state. A pick flips it in
     * place and the menu stays open. Since 2.7.5.
     */
    mark?: 'switch' | undefined;
    disabled?: boolean;
    danger?: boolean;
    /**
     * A second level, opened beside the row on hover, a click or ArrowRight; the
     * row's own `onSelect` then never runs. A pick closes both levels. Since 2.7.5.
     */
    children?: ReadonlyArray<MenuRow | string>;
    onSelect: () => void;
}
export interface MenuOptions {
    /** A search box at the top with this placeholder; rows filter as the user types. */
    find?: string;
    ariaLabel?: string;
    /** Where the menu opens: under the anchor (default), or beside it, as a column of buttons wants. Since 2.6.0. */
    placement?: 'below' | 'beside';
    /** Beside only: a wider element the menu clears as well as the anchor (the rail, not one button in it). Since 2.6.0. */
    edge?: HTMLElement | undefined;
    /** False leaves focus where it is, as a submenu opened by hover wants. Default true. Since 2.7.5. */
    focus?: boolean;
}
/**
 * A popup menu under `anchor`, or beside it. Rows are buttons; a `{ head }` string starts a
 * group. Returns the closer. Exported for the dialog tier, whose context menu
 * and pickers want the same shape. It reads only the document, the overlay
 * opener and the translations, so any widget context serves, and so does a
 * bottom bar context.
 */
export declare function openMenu(ctx: WidgetContext | Pick<WidgetContext, 'document' | 'openOverlay' | 'translate'>, anchor: HTMLElement, rows: ReadonlyArray<MenuRow | string>, opts?: MenuOptions): () => void;
/** Hand `text` to the browser as a file. False when the runtime has no way to (no `Blob`, no object URLs). */
export declare function downloadText(doc: Document, filename: string, text: string, mime: string): boolean;
/** `SYMBOL-5m-2026-01-31-09-15` with the characters a filename cannot carry removed. */
export declare function captureName(symbol: string, interval: string, now?: Date): string;
