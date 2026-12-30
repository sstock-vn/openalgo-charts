import type { WidgetStorage } from './widget-storage.js';
interface Frame {
    left: number;
    top: number;
}
/** The storage name of the spot: the bar's offset from the chart frame's top left corner, in px. */
export declare const TOOLBAR_SPOT_KEY = "drawbar-spot";
export interface ToolbarSpot {
    x: number;
    y: number;
}
/** A stored spot as a fresh record, or null when it is not two finite numbers. */
export declare function readSpot(raw: unknown): ToolbarSpot | null;
/** The drawing toolbar's saved spot, or null when there is none. */
export declare function readToolbarSpot(storage: Pick<WidgetStorage, 'get'> | undefined): ToolbarSpot | null;
/**
 * Drags `bar` by `grip`: a primary-button press, then every move on the
 * document shifts the bar by the pointer's travel through `move(dx, dy)`,
 * and the release hands the result to `done`. Returns the detach.
 */
export declare function attachToolbarGrip(doc: Document, grip: HTMLElement, move: (dx: number, dy: number) => void, done: () => void): () => void;
/**
 * The spot of a bar and its grip in one: `spot()` is null until the bar is
 * dragged or a spot was saved; a drag re-places the bar through `place()` and
 * saves where it ends. A following bar that is dragged stays where it was put
 * from then on. With no grip, only a saved spot applies.
 */
export declare function toolbarSpot(opts: {
    doc: Document;
    storage: WidgetStorage | undefined;
    grip: HTMLElement | undefined;
    bar: HTMLElement;
    frame: () => Frame | null;
    place: () => void;
}): {
    spot(): ToolbarSpot | null;
    detach(): void;
};
export {};
