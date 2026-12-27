import type { StorageLike, WidgetStorage } from './widget-storage.js';
/** Clock and calendar units accepted by the custom interval dialog. */
export type TimeframeUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'quarters' | 'years';
/** Create a bounded positive interval token without accepting fractional candles. */
export declare function customTimeframeCode(count: number, unit: TimeframeUnit): string;
/** Saved panes can still use a calendar choice removed from the visible menu. */
export declare function restoreTimeframeCode(code: unknown): void;
export declare function timeframeIdentity(code: string): string;
export interface TimeframePreferencesOptions {
    storage: StorageLike | null;
    key: string;
    defaults: readonly string[];
}
/** Share one handle across panes. Selection belongs to each pane, never this store. */
export interface TimeframePreferences {
    favorites(): readonly string[];
    custom(): readonly string[];
    toggle(code: string): void;
    addCustom(code: string): void;
    removeCustom(code: string): void;
    subscribe(listener: () => void): () => void;
    /** Re-read persistence after an asynchronous host store loads; keep local edits. */
    reload(): void;
    destroy(): void;
}
/** Versioned best-effort persistence; blocked storage retains usable in-memory state. */
export declare function createTimeframePreferences(options: TimeframePreferencesOptions): TimeframePreferences;
/** Bridge the widget's async-loaded mirror without introducing another durable store. */
export declare function storedTimeframePreferences(storage: WidgetStorage, defaults: readonly string[]): TimeframePreferences;
