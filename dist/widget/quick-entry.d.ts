import { type WidgetContext } from './context.js';
import { type SymbolSearch } from './symbol-picker.js';
export interface QuickEntryOptions {
    /** The host decides whether this chart currently owns direct typing. */
    enabled(): boolean;
    onSymbol(symbol: string, exchange?: string): void;
    onInterval(code: string): void;
    search?: SymbolSearch | undefined;
    /** A letter opens the symbol search dialog instead of the small entry box (needs `search`). */
    dialog?: boolean | undefined;
    /** The codes the host offers; with `match: 'listed'` a typed interval commits one of these. */
    intervals?: (() => readonly string[]) | undefined;
    /** Whether the host serves a code that is not listed. */
    canSelect?: ((code: string) => boolean) | undefined;
    /**
     * `'parsed'` commits the typed code as the parser read it (`1d` stays `1d`).
     * `'listed'` commits the listed code that buckets the same way (`1d` is `D`,
     * `60` is `1h`), then an unlisted code `canSelect` accepts, else says the
     * interval is not recognised. Default `'parsed'`.
     */
    match?: 'parsed' | 'listed' | undefined;
    /** Digits that open symbol entry rather than interval entry. Default none. */
    symbolKeys?: string | undefined;
}
export interface QuickEntryHandle {
    close(): void;
    destroy(): void;
}
/** Start a symbol or interval box from an unclaimed plain key on the focused chart. */
export declare function mountQuickEntry(ctx: WidgetContext, options: QuickEntryOptions): QuickEntryHandle;
export declare const QUICK_ENTRY_CSS = "\n.oac-widget .oac-quick-entry{width:min(330px,calc(100vw - 32px));padding:12px}\n.oac-widget .oac-quick-entry__input{width:100%;box-sizing:border-box;background:var(--oac-panel);color:var(--oac-tx);border:1px solid var(--oac-bd);border-radius:4px;padding:9px;font:inherit}\n.oac-widget .oac-quick-entry__message{min-height:20px;padding-top:5px;color:var(--oac-danger)}\n";
