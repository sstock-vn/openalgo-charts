import { type WidgetTranslationOptions } from './localization.js';
export type ToastKind = 'info' | 'success' | 'error';
/** How long each kind stays, in ms. 0 keeps it until it is dismissed. */
export declare const TOAST_MS: Readonly<Record<ToastKind, number>>;
/** Newest at the bottom; beyond this many the oldest goes. */
export declare const TOAST_MAX = 5;
/** How long the leave transition runs before the node is removed. */
export declare const TOAST_LEAVE_MS = 160;
export interface ToastOptions {
    /** Overrides the kind's stay. 0 keeps it up. */
    ms?: number;
}
export interface ToastHandle {
    readonly node: HTMLElement;
    dismiss(): void;
}
export interface Toaster {
    toast(message: string, kind?: ToastKind, opts?: ToastOptions): ToastHandle;
    /** Take every toast down now. */
    clear(): void;
    /** Number of toasts currently showing. */
    count(): number;
    destroy(): void;
}
/**
 * Mount the toast stack into `host` (an empty element the shell positions
 * over the chart). `doc` is the host's document unless given, for a fake DOM.
 */
export declare function mountToasts(host: HTMLElement, doc?: Document, translation?: WidgetTranslationOptions): Toaster;
