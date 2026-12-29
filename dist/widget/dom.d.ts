/**
 * The widget's small DOM kit: element and glyph factories, the focus rules
 * the overlay stack and the keymap share, and the placement maths that puts
 * a panel beside, below or over its anchor inside the widget. No state, and
 * nothing of the widget's own: the leaf the rest of the chrome builds on.
 */
/** HTML-escape the four characters that matter in text and attribute values. */
export declare const esc: (s: unknown) => string;
/** Create an element with a class and optional attributes. */
export declare function h<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, className?: string, attrs?: Record<string, string>): HTMLElementTagNameMap[K];
/**
 * A glyph span. The markup is a string from the draw tier's icon builders,
 * so this is the one place `innerHTML` is written, and it only ever wraps a
 * trusted `<svg>` from the registry.
 */
export declare function glyph(doc: Document, svg: string, kind: 'tool' | 'chrome'): HTMLSpanElement;
/** Whether a key event came from a text control, where chords stay out of the way. */
export declare function inTextField(target: unknown): boolean;
/** Whether `n` can take focus: a control, enabled, and not under a `hidden`. */
export declare function focusable(n: Element | null): n is HTMLElement;
export declare const focusables: (root: Element) => HTMLElement[];
export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
}
export interface Size {
    width: number;
    height: number;
}
/**
 * Where a panel of `size` goes beside `anchor` without leaving `bounds`: to
 * the right of it by `gap`, its top on the anchor's top, then pulled up (never
 * past `pad`) when it would run off the bottom, and flipped to the left only
 * when the right has no room at all. Coordinates are in whatever space the
 * anchor and the bounds share.
 */
export declare function placeBeside(anchor: Box, size: Size, bounds: Size, gap?: number, pad?: number): {
    left: number;
    top: number;
    side: 'left' | 'right';
};
/** A panel under `anchor`, left-aligned with it, flipped above when there is no room below. */
export declare function placeBelow(anchor: Box, size: Size, bounds: Size, gap?: number, pad?: number): {
    left: number;
    top: number;
};
export type TipSide = 'right' | 'left' | 'top' | 'bottom';
/** A tip centred on the anchor's edge, flipped across it when its side has no room. */
export declare function placeTip(anchor: Box, size: Size, bounds: Size, side?: TipSide, gap?: number, pad?: number): {
    left: number;
    top: number;
};
/** An element's box in the coordinate space of `root` (the widget), not the viewport. */
export declare function boxIn(root: HTMLElement, el: Element): Box;
