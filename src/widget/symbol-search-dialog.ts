import { chromeIconSvg } from '@sstock/charts/draw';
import { h, type WidgetContext } from './context';
import { widgetText } from './localization';
import { addWidgetStyles } from './styles';
import { mountSymbolPicker, type SymbolPickerHandle, type SymbolSearch } from './symbol-picker';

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
export function openSymbolSearchDialog(ctx: WidgetContext, options: SymbolSearchDialogOptions): () => void {
  const doc = ctx.document;
  addWidgetStyles(doc, SYMBOL_SEARCH_DIALOG_CSS);
  const title = options.title ?? widgetText(ctx, 'schema.ui.symbolSearch', {}, 'Symbol search');
  const el = h(doc, 'div', 'oac-symbol-search', { 'aria-label': title });
  const head = h(doc, 'div', 'oac-dialog__head');
  const heading = h(doc, 'div', 'oac-dialog__title');
  heading.textContent = title;
  const x = h(doc, 'button', 'oac-btn oac-btn--icon', { type: 'button', 'aria-label': widgetText(ctx, 'Close') });
  x.innerHTML = chromeIconSvg('close');
  head.append(heading, x);
  const field = h(doc, 'label', 'oac-symbol-search__field');
  const icon = h(doc, 'span', 'oac-symbol-search__icon', { 'aria-hidden': 'true' });
  icon.innerHTML = chromeIconSvg('search');
  const input = h(doc, 'input', 'oac-symbol-search__input', {
    type: 'text',
    autocomplete: 'off',
    spellcheck: 'false',
    'aria-label': widgetText(ctx, 'schema.ui.symbol', {}, 'Symbol'),
    placeholder: widgetText(ctx, 'schema.ui.searchPlaceholder', {}, 'Search'),
  });
  input.value = options.initial ?? '';
  field.append(icon, input);
  const results = h(doc, 'div', 'oac-symbol-search__results');
  const hint = h(doc, 'div', 'oac-symbol-search__hint');
  hint.textContent = widgetText(ctx, 'schema.ui.typeOnChartHint', {}, 'Start typing on the chart to open this search');
  el.append(head, field, results, hint);
  let picker: SymbolPickerHandle | null = null;
  const close = ctx.openOverlay(el, {
    placement: 'center',
    modal: true,
    dismissOnOutside: true,
    initialFocus: input,
    onClose: () => {
      picker?.destroy();
      picker = null;
    },
  });
  picker = mountSymbolPicker(ctx, input, {
    search: options.search,
    container: results,
    ...(options.context === undefined ? {} : { context: options.context }),
    onSelect: (symbol, exchange) => {
      close();
      options.onSelect(symbol, exchange);
    },
  });
  x.addEventListener('click', close);
  picker.open();
  if (options.selectInitial === false) input.setSelectionRange(input.value.length, input.value.length);
  else input.select();
  return close;
}

// The field is the dialog's search line, not a boxed control: the focus rule
// outweighs the widget's text-field glow (an input with three :not()s) on purpose.
const SYMBOL_SEARCH_DIALOG_CSS = `
.oac-widget .oac-symbol-search{display:flex;flex-direction:column;width:min(840px,calc(100% - 32px));height:min(680px,calc(100% - 32px));padding:0}
.oac-widget .oac-symbol-search>.oac-dialog__head{padding:18px 20px 14px;border-bottom:1px solid var(--oac-bd-soft)}
.oac-widget .oac-symbol-search .oac-dialog__title{font-size:18px}
.oac-widget .oac-symbol-search__field{display:flex;align-items:center;gap:10px;padding:10px 20px;border-bottom:1px solid var(--oac-bd-soft);cursor:text}
.oac-widget .oac-symbol-search__icon{display:flex;color:var(--oac-mut)}
.oac-widget .oac-symbol-search .oac-symbol-search__input::placeholder{color:var(--oac-faint);text-transform:none}
.oac-widget .oac-symbol-search .oac-symbol-search__input{flex:1 1 auto;min-width:0;border:0;border-radius:0;outline:0;box-shadow:none;background:transparent;color:var(--oac-tx);font:inherit;font-size:16px;text-transform:uppercase;padding:4px 0}
.oac-widget .oac-symbol-search .oac-symbol-search__field>input[type=text].oac-symbol-search__input:focus-visible{border:0;box-shadow:none;outline:0}
.oac-widget .oac-symbol-search__results{display:flex;flex-direction:column;flex:1 1 auto;min-height:0}
.oac-widget .oac-symbol-search__hint{flex:none;padding:10px 20px;text-align:center;color:var(--oac-mut);font-size:12px;background:var(--oac-elev)}
`;
