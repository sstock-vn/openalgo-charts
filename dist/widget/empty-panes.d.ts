import { type WidgetContext } from './context.js';
/** Where an interval with no bars is said. An object says it in the panes, with a picture of the host's over the price pane. */
export type WidgetEmptyState = 'status' | 'panes' | {
    picture(document: Document): Element;
};
export interface EmptyPanesHandle {
    show(on: boolean): void;
    destroy(): void;
}
/** Mount over `stage`, hidden until `show(true)`. */
export declare function mountEmptyPanes(ctx: WidgetContext, stage: HTMLElement, state: Exclude<WidgetEmptyState, 'status'>): EmptyPanesHandle;
/** Laid over the plots and out of the pointer's way, so the crosshair and the menus work as ever. */
export declare const EMPTY_PANES_CSS: string;
