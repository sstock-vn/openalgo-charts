import { type TipSide } from './dom.js';
export interface OverlayOptions {
    /** The control the panel opens from; positions the panel and keeps a click on it from counting as outside. */
    anchor?: HTMLElement | undefined;
    /** Where the panel goes relative to the anchor. Default `below`; `center` ignores the anchor. */
    placement?: 'below' | 'beside' | 'center';
    /** A second element the panel should clear when placed beside (the rail, not just the button in it). */
    edge?: HTMLElement | undefined;
    /** Space between a panel placed beside and what it clears. Default 6. Since 2.7.5. */
    gap?: number | undefined;
    /** A panel placed beside starts this far below its anchor's top (negative: above), then is held inside. Default 0. Since 2.7.5. */
    offsetY?: number | undefined;
    /** Draw a scrim and refuse outside dismissal. Default false; `center` placement implies it. */
    modal?: boolean;
    /** Where focus lands: an element, `null` to leave focus where it is, or the first control (default). */
    initialFocus?: HTMLElement | null | undefined;
    /** Close on a press outside the panel and its anchor. Default: not modal. */
    dismissOnOutside?: boolean;
    /** Close on Escape. Default true. */
    dismissOnEscape?: boolean;
    /** Give focus back to the opener on close. Default true. */
    restoreFocus?: boolean;
    onClose?: () => void;
}
export interface OverlayStack {
    open(el: HTMLElement, opts?: OverlayOptions): () => void;
    /** Close the newest overlay. False when nothing is open. */
    closeTop(): boolean;
    closeAll(): void;
    top(): HTMLElement | null;
    size(): number;
    /** Hide one overlay and its scrim without closing its session. Returns an idempotent resume. */
    suspend?(el: HTMLElement): () => void;
    /** The layer element overlays are appended to. */
    readonly layer: HTMLElement;
    destroy(): void;
}
/**
 * One stack per widget. Each module opens and closes its own panel; what none
 * of them can know is what else is open. The stack knows: Escape closes only
 * the newest thing, Tab stays inside it, a press outside closes a popover but
 * not a dialog, and focus goes back where it came from.
 */
export declare function createOverlayStack(root: HTMLElement, doc: Document): OverlayStack;
export interface TipSpec {
    title: string;
    /** The accessible name, when it must say more than the title. Default: the title. Since 2.5.10. */
    label?: string | undefined;
    /** The chord, shown in monospace after the title. */
    chord?: string | undefined;
    /** A second, muted line. */
    sub?: string | undefined;
    side?: TipSide;
    /** `'inline'` puts `sub` on the title's line, for a compact rail tip. Default `'stacked'`. Since 2.7.5. */
    layout?: 'stacked' | 'inline' | undefined;
}
/** A spec, or a function read at show time for a control whose label follows its state. */
export type TipSource = TipSpec | (() => TipSpec | null);
export interface TipController {
    /** Give `target` a hover label. `dwellMs` delays it; 0 shows on entry. */
    attach(target: HTMLElement, spec: TipSource, dwellMs?: number): void;
    /** Re-read a control's spec into its accessible name. */
    refreshLabel(target: HTMLElement): void;
    show(target: HTMLElement): void;
    hide(): void;
    /** The control the tip is up for, or null. */
    target(): HTMLElement | null;
    destroy(): void;
}
/** How long the pointer rests on a rail control before its label appears. */
export declare const TIP_DWELL_MS = 600;
/**
 * One tip node per widget. A `title` waits about a second, cannot be styled
 * and cannot carry a second line, which is no use on a rail of near-identical
 * glyphs or on a bar of bare icons. Specs are read at show time, because a
 * group button stands for whichever tool was last picked from it.
 */
export declare function createTipController(root: HTMLElement, layer: HTMLElement, doc: Document): TipController;
