import { type WidgetContext } from './context.js';
import { type SymbolSearch } from './symbol-picker.js';
export interface SymbolSearchDialogOptions {
    search: SymbolSearch;
    onSelect(symbol: string, exchange?: string): void;
    /** What the field opens with, selected so the first key replaces it (see `selectInitial`). Default empty. */
    initial?: string;
    /**
     * Select `initial`, so the first key replaces it. False puts the caret after
     * it instead, for a search opened by a key typed on the chart, whose next
     * keys continue that one. Default true.
     */
    selectInitial?: boolean;
    /** Default "Symbol search"; a compare or add-symbol dialog names its own purpose. */
    title?: string;
    /** As the picker's: answers that arrive for another chart context are dropped. */
    context?: () => unknown;
}
/**
 * The symbol search as a dialog of its own: a title, the field, and the
 * results listed in the dialog under column labels rather than in a list
 * hanging off the field. A pick, Escape, its close button or a press outside
 * closes it, since it only picks and has nothing to lose. Returns the closer.
 */
export declare function openSymbolSearchDialog(ctx: WidgetContext, options: SymbolSearchDialogOptions): () => void;
