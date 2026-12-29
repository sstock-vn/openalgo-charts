import type { ChartSettingsInput, IndicatorInputPresentation } from '../index.js';
import type { SettingsField } from '../draw/index.js';
import { type OverlayOptions } from './context.js';
import { type WidgetTranslationOptions } from './localization.js';
import { type ColorPickerLook, type ColorPickerOptions } from './color-picker.js';
export type FormKind = 'boolean' | 'number' | 'color' | 'text' | 'multiline' | 'select' | 'opacity' | 'colorPair' | 'custom' | 'symbol' | 'session' | 'price' | 'timestamp';
/**
 * One row of a generated form, whatever schema it came from. The presentation
 * fields come from the input: `activeWhen` and `visibleWhen` are re-read on
 * every change, and consecutive controls sharing `inline` share one row. A
 * `colorPair`, a `custom` body and a `multiline` box always take a row of
 * their own, whatever `inline` they carry.
 */
export interface FormControl extends IndicatorInputPresentation {
    /** The flat key `onChange` reports. A `colorPair` reports its halves' keys instead. */
    key: string;
    kind: FormKind;
    label: string;
    /** Sub-heading the row sits under; consecutive rows with one group share a header. */
    group?: string | undefined;
    /** Help text; rendered as a hover affordance beside the label. */
    tooltip?: string | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    /** `select` only. Absent means free-form: the control becomes a text box. */
    options?: readonly {
        label: string;
        value: string;
    }[] | undefined;
    /** `colorPair` only: the switch (optional) and the two swatches. */
    pair?: {
        enabled?: {
            key: string;
        } | undefined;
        up: {
            key: string;
            label: string;
        };
        down: {
            key: string;
            label: string;
        };
    } | undefined;
    /** `custom` only: what the dialog renders in the control column. */
    custom?: string | undefined;
    /** `boolean` only: a pressed button showing this text (a B or an I) in place of a switch. Since 2.7.5. */
    toggle?: string | undefined;
}
type FormValues = Readonly<Record<string, unknown>>;
export interface FormOptions extends WidgetTranslationOptions {
    values: FormValues;
    /** Shared overlay owner for nested colour pickers. */
    openOverlay?: ColorPickerOptions['openOverlay'];
    /** How its colour pickers look. Since 2.7.5. */
    colorPicker?: ColorPickerLook | undefined;
    /** Every edit, with the value in the control's declared type. */
    onChange(key: string, value: unknown): void;
    /**
     * Why a control, or one option of a select, cannot act right now, or null
     * when it can. Drawn disabled with the reason as its title, never hidden: a
     * greyed row is information, an absent one is a mystery. Asked again after
     * every edit and every `sync`, beside the control's `activeWhen`, and its
     * reason wins where both apply because the host knows the context.
     */
    unavailable?(key: string, option?: string): string | null;
    /** Prefix for element ids, so two forms in one document never share one. */
    idPrefix: string;
    /**
     * Emit colour and slider edits on `input` as well as `change`, for a dialog
     * that previews live. Off, a colour is one edit when the picker closes and a
     * slider one edit on release, which is what a per-edit undo history wants.
     */
    live?: boolean;
    /** Keep an invalid numeric draft visible for validation when a form is saved. */
    preserveInvalidNumbers?: boolean;
    /** Renders the control column of a `custom` row. Null skips the row. */
    custom?(control: FormControl, row: HTMLElement): HTMLElement | null;
}
export interface FormHandle {
    el: HTMLElement;
    /**
     * Re-read `values` into every control the user is not currently in, hidden
     * ones included, then re-read which controls are shown and editable.
     */
    sync(values: FormValues): void;
    /** Every control's current value, keyed the way `onChange` reports it; a hidden draft included. */
    values(): Record<string, unknown>;
    /**
     * Validate typed drafts without replacing them or committing settings. A
     * hidden or disabled control is skipped: it cannot be corrected from where
     * the user is, so its draft never blocks a save, and it is never written.
     */
    validate(): boolean;
    /** Attach a rejected native write to its field; null clears that error. */
    setError(key: string, message: string | null): void;
    /** Focus the first enabled control. */
    focusFirst(): boolean;
    /** Dispose nested controls and any open overlays before removing the form. */
    destroy(): void;
}
/**
 * Chart-settings and indicator inputs. `source` becomes a select over the
 * canonical price sources; a `colorPair` keeps its two or three keys.
 * `intervals`, the codes the host serves, fills an `interval` select in their
 * order; without it the select offers the built-in tokens and every
 * registered code.
 */
export declare function controlsFromInputs(inputs: readonly ChartSettingsInput[], translation?: FormTranslationOptions, intervals?: readonly string[]): FormControl[];
export interface FormTranslationOptions extends WidgetTranslationOptions {
    /** Stable descriptor scope, for example settings or indicator.ema. */
    scope: string;
}
/**
 * Draw-tier fields. `lineStyle` is a select with a fixed option list, an
 * `opacity` is a slider read in percent, `levels` is left to the dialog (the
 * level editor is its own surface), and the text tool's content is the one
 * multi-line box.
 */
export declare function controlsFromFields(fields: readonly SettingsField[], translation?: FormTranslationOptions): FormControl[];
/** Print a number without float noise: 1.5 stays 1.5, 2.0000000000000004 prints 2. */
export declare function formatNumber(n: number): string;
/** `h` with the text most dialog calls want in place of attributes: one element factory, two call shapes. */
export declare function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, className?: string, text?: string): HTMLElementTagNameMap[K];
/**
 * Chrome-grid path data the registry derives rather than lists (a layout
 * picker's tile), in the frame `chromeIconSvg` draws, so it sits beside the
 * listed glyphs at one weight. Every picture the widget shows is registry
 * data: a glyph drawn here instead would escape the registry's checks.
 */
export declare function glyphSvg(path: string): string;
/** A chrome glyph wrapped for the stylesheet's `.oac-glyph--chrome` sizing. */
export declare function chromeGlyph(doc: Document, id: string): HTMLElement;
type ButtonVariant = 'ghost' | 'primary' | 'danger';
export interface ButtonSpec {
    label: string;
    /** Chrome icon id. With `iconOnly` the label becomes the accessible name. */
    icon?: string;
    iconOnly?: boolean;
    variant?: ButtonVariant | undefined;
    onClick?: (e: MouseEvent) => void;
    /** Chord hint for the title, as `Ctrl+D`. */
    chord?: string | undefined;
}
/** A flat `.oac-btn`. Icon-only buttons carry their label as `aria-label` and `title`. */
export declare function button(doc: Document, spec: ButtonSpec): HTMLButtonElement;
/** A select wrapped for the stylesheet's custom chevron. */
export declare function selectBox(doc: Document): {
    wrap: HTMLElement;
    select: HTMLSelectElement;
};
/**
 * Keys typed inside a dialog are the dialog's. The widget's chords (Delete
 * for a drawing, a letter arming a tool) live on the root and must not read a
 * Backspace in a number box as a delete. Escape and Tab still travel: the
 * shell's overlay stack owns closing and the focus trap.
 */
export declare function stopOwnKeys(node: HTMLElement): void;
interface DialogFrame {
    /** The card (`role="dialog"`), handed to `openOverlay` as is. */
    el: HTMLElement;
    head: HTMLElement;
    body: HTMLElement;
    foot: HTMLElement;
    /** Left slot of the footer, for a secondary control. */
    lead: HTMLElement;
    /** Right slot of the footer; the confirming action goes last. */
    actions: HTMLElement;
    closeButton: HTMLButtonElement;
    setTitle(title: string): void;
}
interface DialogFrameSpec extends WidgetTranslationOptions {
    title: string;
    /** Extra class on the card. */
    className?: string;
    /** The close affordance top right. Escape and the scrim are the overlay stack's. */
    onClose(): void;
    /**
     * The close as the word rather than the icon, for a compact list panel whose
     * rows act through words too and which carries no glyph (the objects panel,
     * the alerts list). Default: the icon every form dialog shows.
     */
    closeText?: boolean;
}
/**
 * The furniture every dialog shares: title left, close top right, a
 * scrolling body, and a footer with a lead slot on the left and the actions
 * on the right. The card is `.oac-panel`; the overlay stack adds `.oac-dialog`
 * (centred, over a scrim) or `.oac-pop` (anchored) when it opens the card,
 * so one frame serves a modal and a popover.
 */
export declare function dialogFrame(doc: Document, spec: DialogFrameSpec): DialogFrame;
/** What every mount function returns: the shell's `DialogHandle` plus the node and a liveness probe. */
export interface PanelHandle {
    el: HTMLElement;
    close(): void;
    isOpen(): boolean;
}
/** The slice of the widget context a panel needs to show itself. */
interface PanelHost {
    openOverlay(el: HTMLElement, opts?: OverlayOptions): () => void;
}
/**
 * A dialog that cannot open says why in a toast, and hands back a handle that
 * is already closed, so the caller treats it like any other.
 */
export declare function declinedPanel(ctx: {
    readonly document: Document;
    toast(message: string, kind?: 'info'): unknown;
}, why: string): PanelHandle;
/**
 * Put `panel` on the shell's overlay stack and return the handle.
 *
 * The stack owns focus, Escape, the outside press and the node's removal, and
 * reports each through `onClose`; the dialog owns what closing means (a
 * settings dialog reverts, a text editor cancels). The two meet here so that
 * whichever side closes first, the other runs exactly once: a dialog closing
 * itself must not have the stack call it back into a second close, and the
 * stack closing the dialog must not have the dialog ask the stack again.
 */
export declare function openPanel(host: PanelHost, panel: HTMLElement, opts: OverlayOptions, onDismiss: () => void): PanelHandle;
/** The slice of a chart a popover needs to sit beside a drawing. */
interface AnchorChart {
    timeToCoordinate(time: number): number;
    priceToCoordinate(price: number, paneIndex?: number): number | null;
    panes(): ReadonlyArray<{
        element: HTMLElement;
    }>;
}
/**
 * Where a popover about `drawings` goes, in root px: just below the lowest
 * anchor of the selection, or a little way in from the corner when no anchor
 * is on screen. Chart coordinates are container-relative, and the container
 * sits to the right of the rail, so its offset inside the root is added.
 * `screenOf` places a drawing the chart's time and price maps cannot, one
 * pinned to the viewport; the controller's `screenPoints` is the one to pass.
 */
export declare function selectionPoint(root: HTMLElement, chart: AnchorChart, drawings: ReadonlyArray<{
    id?: string;
    paneIndex: number;
    points: ReadonlyArray<{
        time: number;
        price: number;
    }>;
}>, screenOf?: (id: string) => ReadonlyArray<{
    x: number;
    y: number;
}> | null): {
    x: number;
    y: number;
};
interface TabSpec {
    id: string;
    label: string;
    /** Chrome icon id for the glyph beside the label. */
    icon?: string;
}
interface TabListHandle {
    el: HTMLElement;
    /** Mark `id` as the selected tab. The buttons stay put, so a focused one keeps its focus. */
    setActive(id: string): void;
}
/**
 * A tab list, as a vertical rail (`rail`) or a row. Every tab carries its
 * glyph, per the UI standard; `onPick` runs on click and on arrow keys, and
 * the list marks the pick itself.
 */
export declare function tabList(doc: Document, tabs: readonly TabSpec[], active: string, layout: 'rail' | 'row', onPick: (id: string) => void): TabListHandle;
interface PlaceAt {
    /** Below this control, left edges aligned; above it when the bottom has no room. */
    anchor?: HTMLElement;
    /** At this point, in root px (a context menu at the pointer). */
    point?: {
        x: number;
        y: number;
    };
}
/**
 * Position an absolutely placed panel inside `root`. Measured after the
 * panel is in the document, so it has a size; clamped so it never runs past
 * the widget's edge, which on a right-hand price axis is the usual case.
 */
export declare function placePanel(root: HTMLElement, panel: HTMLElement, at: PlaceAt): void;
/**
 * Render `controls` into `host` (emptied first). Rows sit under small
 * uppercase group headers; a boolean sits in the switch column in front of its
 * label; everything else sits in the control column on the right.
 */
export declare function renderForm(host: HTMLElement, controls: readonly FormControl[], opts: FormOptions): FormHandle;
export {};
