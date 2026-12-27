/**
 * The contract between the widget shell and everything mounted inside it.
 *
 * `WidgetContext` is what the shell hands to the rail, the top bar, the
 * status line and every dialog: the chart and the drawing controller, the
 * root element, the theme in force, the keymap, a toast, an overlay opener
 * that positions, focus-traps and Escape-closes whatever it is given, and a
 * small event bus. A dialog module never reaches for the document on its own;
 * everything it needs to place itself or to hand focus back comes from here.
 *
 * The rest of this file is what every part of that contract shares: the
 * drawing and history helpers the controls act through, the bus, and the
 * dialog registry through which the dialog tier makes its mount functions
 * known. The furniture behind the contract has modules of its own, and this
 * one exports their names too: the DOM kit (dom.ts), the storage wrapper
 * (widget-storage.ts), and the overlay stack and the tooltip (overlays.ts).
 */
import type { AlertController, Chart, ChartObjects, ChartSettingsValues, ChartTheme, DataVariant } from '../index.js';
import { type DrawingController, type DrawingTool } from '../draw/index.js';
import type { Keymap } from './keymap.js';
import type { ToastHandle, ToastKind } from './toast.js';
import type { WidgetThemeName } from './tokens.js';
import type { WidgetTranslator } from './localization.js';
import type { SymbolSearch } from './symbol-picker.js';
import type { ChartHistory } from './history.js';
import type { DrawingTemplates } from './drawing-templates.js';
import type { OverlayOptions, OverlayStack, TipController } from './overlays.js';
import type { WidgetStorage } from './widget-storage.js';
export { esc, h, glyph, inTextField, focusable, focusables, placeBeside, placeBelow, placeTip, boxIn } from './dom.js';
export type { Box, Size, TipSide } from './dom.js';
export { WidgetStorage, STORAGE_PREFIX, defaultStorage } from './widget-storage.js';
export type { StorageLike, AsyncStorageLike, WidgetStorageError, WidgetStorageOptions } from './widget-storage.js';
export { createOverlayStack, createTipController, TIP_DWELL_MS } from './overlays.js';
export type { OverlayOptions, OverlayStack, TipSpec, TipSource, TipController } from './overlays.js';
/**
 * The ids among `ids` the user may edit: a drawing whose policy sets
 * `editable` false is not one of them. Every widget control that edits a
 * drawing takes its enabled state from this, so none is offered and then
 * refused by the controller.
 */
export declare function editableIds(draw: DrawingController, ids: readonly string[]): string[];
/** The registered tool a drawing names, or null for one this build does not carry. */
export declare function drawingToolOf(id: string): DrawingTool | null;
/**
 * One undo or redo press from any control: the chart-wide timeline when the
 * context carries one, the drawing controller's own otherwise, so every
 * button, chord and sheet walks the same steps.
 */
export declare function historyPress(ctx: Pick<WidgetContext, 'draw' | 'history'>, direction: 'undo' | 'redo'): boolean;
/**
 * Run `run` as one step of the chart-wide timeline, however many controller
 * calls it makes, so one user action is one undo. A context without the
 * timeline runs it as it is.
 */
export declare function historyStep(ctx: Pick<WidgetContext, 'history'>, label: string | undefined, run: () => void): void;
/** Whether that press would do anything, for the control's enabled state. */
export declare function historyReady(ctx: Pick<WidgetContext, 'draw' | 'history'>, direction: 'undo' | 'redo'): boolean;
export type BusHandler<T = unknown> = (payload: T) => void;
/**
 * A tiny typed event bus. Handlers run in registration order; one that throws
 * does not stop the others, because a host's listener failing must not take
 * the shell's own bookkeeping with it.
 */
export declare class WidgetBus<Events extends Record<string, unknown> = Record<string, unknown>> {
    private readonly _handlers;
    on<K extends keyof Events & string>(event: K, handler: BusHandler<Events[K]>): () => void;
    off<K extends keyof Events & string>(event: K, handler?: BusHandler<Events[K]>): void;
    emit<K extends keyof Events & string>(event: K, payload: Events[K]): void;
    clear(): void;
}
/** What a dialog module's mount function returns. */
export interface DialogHandle {
    close(): void;
}
/** The mount signature every dialog exports: `(ctx, anchor?) => { close }`. */
export type DialogMount = (ctx: WidgetContext, anchor?: HTMLElement) => DialogHandle;
/**
 * The dialogs the shell knows how to ask for. Each is mounted by the dialog
 * tier and registered here; a shell built without one renders the control
 * that would open it disabled, with its state visible, rather than dead.
 */
export type WidgetDialogName = 'settings' | 'indicatorPicker' | 'indicatorSettings' | 'drawingProperties' | 'contextMenu' | 'levelEditor' | 'textEditor' | 'alertEditor' | 'alerts';
/** Make a dialog's mount function known to every shell. Returns a disposer. */
export declare function registerWidgetDialog(name: WidgetDialogName, mount: DialogMount): () => void;
/** Register several at once, from a module's exports. */
export declare function registerWidgetDialogs(mounts: Partial<Record<WidgetDialogName, DialogMount>>): () => void;
/** Take a dialog out of the registry. False when nothing was registered under the name. */
export declare function unregisterWidgetDialog(name: WidgetDialogName): boolean;
/** The registered mount for a dialog, or null. */
export declare function widgetDialog(name: WidgetDialogName): DialogMount | null;
export declare function registeredWidgetDialogs(): WidgetDialogName[];
/** The events the shell publishes on `ctx.bus`. */
export interface WidgetBusEvents {
    symbol: {
        symbol: string;
        exchange: string;
    };
    interval: {
        interval: string;
    };
    /** The data variant changed; undefined is the feed's default series. */
    variant: {
        variant?: Readonly<DataVariant> | undefined;
    };
    theme: {
        theme: WidgetThemeName;
        chartTheme: ChartTheme;
    };
    /** Something about the workspace changed: the chart type, a restored layout, a pane. */
    layout: {
        reason: string;
        chartType?: string;
    };
    /** The status line's transient message changed. */
    status: {
        text: string;
        kind: 'info' | 'error';
    };
    /** A keymap registration collided with another binding. */
    'keymap:conflict': {
        combo: string;
        kept: string;
        shadowed: string;
    };
    /** Bars finished loading, or failed to. */
    data: {
        symbol: string;
        interval: string;
        bars: number;
        error?: string | undefined;
    };
    [key: string]: unknown;
}
export interface WidgetContext {
    readonly chart: Chart;
    readonly draw: DrawingController;
    /** Live inventory owned by the widget, optional for custom contexts. */
    readonly objects?: ChartObjects | undefined;
    /** Trader alerts owned by the widget, optional for custom contexts. */
    readonly alerts?: AlertController | undefined;
    /**
     * The chart-wide undo timeline. Every undo and redo control goes through it
     * when it is there; a custom context without one falls back to the drawing
     * controller's own history.
     */
    readonly history?: ChartHistory | undefined;
    /**
     * Saved drawing looks, when the host gave the widget a template store:
     * the properties dialog and the floating toolbar offer them.
     */
    readonly drawingTemplates?: DrawingTemplates | undefined;
    /** The `.oac-widget` element every piece of chrome lives in. */
    readonly root: HTMLElement;
    readonly document: Document;
    /** `dark` or `light`, following the chart theme in force. */
    readonly theme: WidgetThemeName;
    /** The engine palette the chart is drawing with. */
    readonly chartTheme: ChartTheme;
    readonly keymap: Keymap;
    readonly bus: WidgetBus<WidgetBusEvents>;
    /** Per-widget persisted preferences; `enabled` is false when `persist` is off. */
    readonly storage: WidgetStorage;
    readonly locale: string | undefined;
    readonly translate?: WidgetTranslator | undefined;
    /** Configured instrument lookup, shared by the header and indicator inputs. */
    readonly symbolSearch?: SymbolSearch | undefined;
    toast(message: string, kind?: ToastKind): ToastHandle;
    /**
     * Show `el` over the widget: positioned from `opts.anchor` (or centred as a
     * dialog), focus-trapped, closed by Escape and by a press outside. Returns
     * the closer.
     */
    openOverlay(el: HTMLElement, opts?: OverlayOptions): () => void;
    /** Put a transient message on the status line. */
    status(text: string, kind?: 'info' | 'error'): void;
    /** Hover labels for controls. */
    readonly tips: TipController;
    /** The overlay stack behind `openOverlay`, for a module that needs to ask what is open. */
    readonly overlays: OverlayStack;
    /** The current symbol and interval, for dialogs that name them. */
    symbol(): {
        symbol: string;
        exchange: string;
    };
    interval(): string;
    /**
     * The intervals the host serves, when it named them (`WidgetOptions.intervals`):
     * a study's timeframe select offers these.
     */
    readonly intervals?: readonly string[] | undefined;
    /**
     * Settings the widget starts at a value of its own rather than the
     * engine's, keyed as the settings schema keys them (since 2.6.3). The
     * dialog's Restore returns to these, so it lands where a fresh widget
     * starts: the drag that moves time alone, not the engine's time and price.
     */
    readonly settingsDefaults?: Readonly<ChartSettingsValues> | undefined;
}
