import type { DataFeed, SymbolMatch } from '../index.js';
import { type WidgetContext } from './context.js';
export type { SymbolMatch };
/**
 * A host's lookup. The original query-only callback remains valid; `signal`
 * aborts once a newer query or a closed picker makes the answer stale.
 */
export type SymbolSearch = (query: string, context?: {
    signal: AbortSignal;
}) => Promise<readonly SymbolMatch[]> | readonly SymbolMatch[];
export declare const SEARCH_DEBOUNCE_MS = 150;
/**
 * The feed's own search, for a widget whose host passes no lookup. The exact
 * symbol on the chart's exchange goes first: Enter takes the first result,
 * and typed text alone used to keep the chart's exchange.
 */
export declare function feedSymbolSearch(feed: DataFeed | undefined, exchange: () => string): SymbolSearch | undefined;
export interface SymbolPickerOptions {
    search: SymbolSearch;
    onSelect(symbol: string, exchange?: string): void;
    /** Changes to this key invalidate answers for the previous chart context. */
    context?: () => unknown;
    variant?: 'desktop' | 'mobile';
    /**
     * Show the results inside this element, under column labels, instead of in a
     * list under the field: for a dialog that is itself the search. They stay
     * with the field empty too (what the search returns for no text), and a
     * search with no match says so.
     */
    container?: HTMLElement;
}
export interface SymbolPickerHandle {
    open(query?: string): void;
    /** Raw entry may be committed only after a search has finished without matches. */
    canCommitRaw(): boolean;
    close(): void;
    destroy(): void;
}
/** Accept secure absolute URLs and root-relative host assets only. */
export declare function safeSymbolIconUrl(value: string | undefined): string | null;
/** Attach the same result controller to either widget input or a host input. */
export declare function mountSymbolPicker(ctx: WidgetContext, input: HTMLInputElement, options: SymbolPickerOptions): SymbolPickerHandle;
/** Rules to add to the widget's shared stylesheet or a custom host stylesheet. */
export declare const SYMBOL_PICKER_CSS = "\n.oac-widget .oac-symbol-picker{min-width:250px;max-width:min(420px,calc(100vw - 24px))}\n.oac-widget .oac-symbol-picker__categories{display:flex;gap:4px;overflow-x:auto;padding:5px 7px;scrollbar-color:var(--oac-sb-thumb) var(--oac-panel);scrollbar-width:thin}\n.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar{height:6px}\n.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-track{background:var(--oac-panel)}\n.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-thumb{background:var(--oac-sb-thumb);border-radius:3px}\n.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-thumb:hover{background:var(--oac-sb-thumb-hover)}\n.oac-widget .oac-symbol-picker__categories:empty{display:none}\n.oac-widget .oac-symbol-picker__category,.oac-widget .oac-symbol-picker__back{background:transparent;border:0;color:inherit;cursor:pointer;padding:4px 7px;font:inherit}\n.oac-widget .oac-symbol-picker__category[aria-pressed=true]{background:var(--oac-elev);border-radius:4px}\n.oac-widget .oac-symbol-picker__row{display:flex;align-items:center;gap:7px;width:100%;text-align:left}\n.oac-widget .oac-symbol-picker__symbol{flex:none;font-weight:600;color:var(--oac-tx)}\n.oac-widget .oac-symbol-picker__name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}\n.oac-widget .oac-symbol-picker__exchange{flex:none;margin-left:auto;color:var(--oac-faint);font-size:11px}\n.oac-widget .oac-symbol-picker__match{background:transparent;color:var(--oac-acc);font-weight:600}\n.oac-widget .oac-symbol-picker__icon{width:18px;height:18px;object-fit:contain}\n.oac-widget .oac-symbol-picker__group{margin-left:auto;opacity:.7}\n.oac-widget .oac-symbol-picker--inline{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0;max-width:none}\n.oac-widget .oac-symbol-picker--inline .oac-menu__body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain}\n.oac-widget .oac-symbol-picker__columns{display:flex;gap:12px;padding:8px 20px 6px;color:var(--oac-mut);font-size:11px;text-transform:uppercase;letter-spacing:.3px}\n.oac-widget .oac-symbol-picker__columns>span{font-weight:400;color:inherit;font-size:inherit}\n.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__row{gap:12px;min-height:40px;padding:0 20px;border-radius:0;border-bottom:1px solid var(--oac-bd-soft);font-size:13px}\n.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__row .oac-symbol-picker__symbol{width:64px;font-size:14px}\n.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__name{color:var(--oac-tx)}\n.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__exchange{font-size:12px}\n.oac-widget .oac-symbol-picker__columns>.oac-symbol-picker__symbol{width:64px}\n.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__empty,.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__status{padding:12px 20px}\n.oac-widget .oac-symbol-picker__empty,.oac-widget .oac-symbol-picker__status{padding:9px;color:var(--oac-mut)}\n";
