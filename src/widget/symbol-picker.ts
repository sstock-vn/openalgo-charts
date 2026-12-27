import type { DataFeed, SymbolMatch } from '@sstock/charts';
import { h, type WidgetContext } from './context';
import { widgetText } from './localization';

export type { SymbolMatch };

/**
 * A result row's ticker, name and exchange. The typed text is marked inside the
 * ticker and the name, so a match is read at a glance rather than found; the
 * exchange gets a column of its own instead of prefixing the ticker.
 */
function rowText(doc: Document, row: HTMLElement, hit: SymbolMatch, query: string): void {
  const symbol = h(doc, 'span', 'oac-menu__label oac-symbol-picker__symbol');
  markMatch(doc, symbol, hit.symbol, query);
  row.appendChild(symbol);
  if (hit.name) {
    const name = h(doc, 'span', 'oac-menu__sub oac-symbol-picker__name');
    markMatch(doc, name, hit.name, query);
    row.appendChild(name);
  }
  if (hit.exchange) {
    const exchange = h(doc, 'span', 'oac-symbol-picker__exchange');
    exchange.textContent = hit.exchange;
    row.appendChild(exchange);
  }
}

/** Write `text` into `el`, with each case-insensitive occurrence of `query` in a `mark`. */
function markMatch(doc: Document, el: HTMLElement, text: string, query: string): void {
  const needle = query.trim().toLowerCase();
  if (needle === '') {
    el.textContent = text;
    return;
  }
  const hay = text.toLowerCase();
  let from = 0;
  for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + needle.length)) {
    if (at > from) el.appendChild(doc.createTextNode(text.slice(from, at)));
    const mark = doc.createElement('mark');
    mark.className = 'oac-symbol-picker__match';
    mark.textContent = text.slice(at, at + needle.length);
    el.appendChild(mark);
    from = at + needle.length;
  }
  if (from < text.length) el.appendChild(doc.createTextNode(text.slice(from)));
}

/**
 * A host's lookup. The original query-only callback remains valid; `signal`
 * aborts once a newer query or a closed picker makes the answer stale.
 */
export type SymbolSearch = (query: string, context?: { signal: AbortSignal }) => Promise<readonly SymbolMatch[]> | readonly SymbolMatch[];
export const SEARCH_DEBOUNCE_MS = 150;

/**
 * The feed's own search, for a widget whose host passes no lookup. The exact
 * symbol on the chart's exchange goes first: Enter takes the first result,
 * and typed text alone used to keep the chart's exchange.
 */
export function feedSymbolSearch(feed: DataFeed | undefined, exchange: () => string): SymbolSearch | undefined {
  if (typeof feed?.searchSymbols !== 'function') return undefined;
  return async (query, context) => {
    const hits = await feed.searchSymbols!({ query, signal: context?.signal });
    const typed = query.trim().toUpperCase();
    const at = hits.findIndex((hit) => !hit.contractGroup && hit.exchange === exchange() && hit.symbol.toUpperCase() === typed);
    return at > 0 ? [hits[at]!, ...hits.slice(0, at), ...hits.slice(at + 1)] : hits; // at is a found index
  };
}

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
export function safeSymbolIconUrl(value: string | undefined): string | null {
  if (typeof value !== 'string') return null;
  const candidate = value.trim();
  if (/^https:\/\/[^\s]+$/i.test(candidate)) {
    try {
      const url = new URL(candidate);
      return url.username || url.password ? null : url.href;
    } catch {
      return null;
    }
  }
  return /^\/(?!\/)[\w./%-]+(?:\?[\w=&.%-]+)?$/.test(candidate) ? candidate : null;
}

/** The phone layout's title and Close above the results. */
function mobileHead(ctx: WidgetContext, close: () => void): HTMLElement {
  const doc = ctx.document;
  const header = h(doc, 'div', 'oac-mobile-results__head');
  const title = h(doc, 'strong');
  title.textContent = widgetText(ctx, 'schema.ui.symbolResults', {}, 'Symbols');
  const button = h(doc, 'button', 'oac-mobile__action', { type: 'button' });
  button.dataset.mobileAction = 'close-search';
  button.textContent = widgetText(ctx, 'schema.ui.closeSearch', {}, 'Close');
  button.addEventListener('click', close);
  header.append(title, button);
  return header;
}

/** Labels over the inline results, laid out on the rows' own columns. */
function columnHead(ctx: WidgetContext): HTMLElement {
  const head = h(ctx.document, 'div', 'oac-symbol-picker__columns', { 'aria-hidden': 'true' });
  const columns = [
    ['symbol', 'schema.ui.symbolColumn', 'Symbol'],
    ['name', 'schema.ui.descriptionColumn', 'Description'],
    ['exchange', 'schema.ui.exchangeColumn', 'Exchange'],
  ] as const;
  for (const [column, key, fallback] of columns) {
    const cell = h(ctx.document, 'span', `oac-symbol-picker__${column}`);
    cell.textContent = widgetText(ctx, key, {}, fallback);
    head.appendChild(cell);
  }
  return head;
}

let nextListId = 0;

/** Attach the same result controller to either widget input or a host input. */
export function mountSymbolPicker(ctx: WidgetContext, input: HTMLInputElement, options: SymbolPickerOptions): SymbolPickerHandle {
  const doc = ctx.document;
  const mobile = options.variant === 'mobile';
  const inline = options.container;
  let destroyed = false;
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: AbortController | null = null;
  let panel: HTMLElement | null = null;
  let list: HTMLElement | null = null;
  let closeOverlay: (() => void) | null = null;
  let hits: readonly SymbolMatch[] = [];
  let category = '';
  let expanded: SymbolMatch | null = null;
  let visible: SymbolMatch[] = [];
  let active = 0;
  let contextAtQuery: string | undefined;
  let query = '';
  let searching = false;

  const clearTimer = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  const invalidate = (): void => {
    sequence++;
    clearTimer();
    pending?.abort();
    pending = null;
  };
  const close = (): void => {
    invalidate();
    const closer = closeOverlay;
    closeOverlay = null;
    panel = null;
    list = null;
    hits = [];
    visible = [];
    expanded = null;
    category = '';
    searching = false;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-controls');
    closer?.();
  };
  const ensurePanel = (): void => {
    if (panel !== null) return;
    panel = h(doc, 'div', `oac-symbol-picker ${inline ? 'oac-symbol-picker--inline' : mobile ? 'oac-mobile-results' : 'oac-menu oac-sym__results'}`, {
      role: mobile ? 'region' : 'listbox',
      'aria-label': widgetText(ctx, 'schema.ui.symbolResults', {}, 'Symbols'),
    });
    // Focus stays in the field, as in any combobox: the top bar puts the
    // chart's symbol back into its field on blur, and a selection is refused
    // once the field no longer holds the text that was searched.
    panel.addEventListener('mousedown', (event) => event.preventDefault());
    if (mobile) panel.appendChild(mobileHead(ctx, close));
    panel.appendChild(h(doc, 'div', 'oac-symbol-picker__categories'));
    if (inline) panel.appendChild(columnHead(ctx));
    list = h(doc, 'div', mobile ? 'oac-mobile-results__list' : 'oac-menu__body');
    list.setAttribute('role', 'listbox');
    list.id = `oac-symbol-picker-${++nextListId}`;
    panel.appendChild(list);
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'true');
    const currentPanel = panel;
    if (inline) {
      inline.appendChild(panel);
      closeOverlay = () => currentPanel.remove();
      return;
    }
    closeOverlay = ctx.openOverlay(panel, {
      anchor: input,
      placement: 'below',
      initialFocus: null,
      dismissOnOutside: true,
      onClose: () => {
        if (panel === currentPanel) close();
      },
    });
  };
  const select = (hit: SymbolMatch): void => {
    if (
      destroyed ||
      searching ||
      !visible.includes(hit) ||
      input.value.trim() !== query ||
      (options.context === undefined ? undefined : JSON.stringify(options.context())) !== contextAtQuery
    )
      return;
    const symbol = hit.symbol.trim();
    if (symbol === '') return;
    // Leave the field while the results still show: a field that commits on
    // change holds its typed text back until then, so only the pick lands.
    input.blur();
    close();
    options.onSelect(symbol, hit.exchange);
  };
  const paint = (): void => {
    if (panel === null || list === null) return;
    const categories = panel.querySelector('.oac-symbol-picker__categories') as HTMLElement;
    categories.textContent = '';
    const classes = Array.from(new Set(hits.map((hit) => hit.assetClass?.trim()).filter((value): value is string => Boolean(value))));
    if (classes.length > 1) {
      for (const value of ['', ...classes]) {
        const button = h(doc, 'button', 'oac-symbol-picker__category', { type: 'button', 'aria-pressed': String(category === value) });
        button.textContent = value || widgetText(ctx, 'schema.ui.allAssets', {}, 'All');
        button.addEventListener('click', () => {
          invalidate();
          category = value;
          expanded = null;
          active = 0;
          paint();
        });
        categories.appendChild(button);
      }
    }
    list.textContent = '';
    const filtered = hits.filter((hit) => category === '' || hit.assetClass === category);
    const group = expanded?.contractGroup;
    visible = group === undefined ? filtered.slice() : group.contracts.filter((hit) => typeof hit.symbol === 'string');
    if (group !== undefined) {
      const back = h(doc, 'button', 'oac-symbol-picker__back', { type: 'button' });
      back.textContent = widgetText(ctx, 'schema.ui.backToSymbols', {}, 'Back to symbols');
      back.addEventListener('click', () => {
        expanded = null;
        active = 0;
        paint();
      });
      list.appendChild(back);
      if (group.label) {
        const label = h(doc, 'div', 'oac-head');
        label.textContent = group.label;
        list.appendChild(label);
      }
    }
    visible.forEach((hit, index) => {
      if (typeof hit.symbol !== 'string') return;
      const button = h(doc, 'button', `oac-symbol-picker__row oac-menu__row${index === active ? ' is-active' : ''}`, {
        type: 'button',
        role: 'option',
      });
      if (mobile) button.dataset.mobileAction = 'pick-symbol';
      const icon = safeSymbolIconUrl(hit.iconUrl);
      if (icon !== null) {
        const image = h(doc, 'img', 'oac-symbol-picker__icon', { src: icon, alt: '' });
        button.appendChild(image);
      }
      rowText(doc, button, hit, query);
      if (hit.contractGroup) {
        const groupHint = h(doc, 'span', 'oac-symbol-picker__group');
        groupHint.textContent = widgetText(ctx, 'schema.ui.showContracts', {}, 'Contracts');
        button.appendChild(groupHint);
      }
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (hit.contractGroup) {
          expanded = hit;
          active = 0;
          paint();
        } else select(hit);
      });
      list?.appendChild(button);
    });
    if (visible.length === 0) {
      const empty = h(doc, 'div', 'oac-symbol-picker__empty', { role: 'status' });
      empty.textContent = widgetText(ctx, 'schema.ui.noSymbols', {}, 'No symbols found');
      list.appendChild(empty);
    }
  };
  const search = (value: string): void => {
    invalidate();
    query = value.trim();
    if (query === '' && !inline) {
      close();
      return;
    }
    category = '';
    expanded = null;
    hits = [];
    visible = [];
    active = 0;
    contextAtQuery = options.context === undefined ? undefined : JSON.stringify(options.context());
    const ticket = sequence;
    searching = true;
    ensurePanel();
    if (panel !== null) (panel.querySelector('.oac-symbol-picker__categories') as HTMLElement).textContent = '';
    const status = (key: `schema.${string}`, fallback: string): void => {
      if (list === null) return;
      const row = h(doc, 'div', 'oac-symbol-picker__status', { role: 'status' });
      row.textContent = widgetText(ctx, key, {}, fallback);
      list.textContent = '';
      list.appendChild(row);
    };
    status('schema.ui.searchingSymbols', 'Searching');
    // Typed text stays committable: a lookup that fails leaves raw entry to the field.
    const failed = (): void => {
      if (ticket !== sequence) return;
      searching = false;
      status('schema.ui.symbolSearchFailed', 'Search unavailable');
    };
    timer = setTimeout(() => {
      timer = null;
      pending = new AbortController();
      let answer: Promise<readonly SymbolMatch[]>;
      try {
        answer = Promise.resolve(options.search(query, { signal: pending.signal }));
      } catch {
        failed();
        return;
      }
      void answer.then((next) => {
        if (
          destroyed ||
          ticket !== sequence ||
          panel === null ||
          input.value.trim() !== query ||
          (options.context === undefined ? undefined : JSON.stringify(options.context())) !== contextAtQuery
        )
          return;
        searching = false;
        hits = next.filter((hit) => typeof hit.symbol === 'string' && hit.symbol.trim() !== '');
        if (hits.length === 0 && !inline) {
          close();
          return;
        }
        active = 0;
        paint();
      }, failed);
    }, SEARCH_DEBOUNCE_MS);
  };
  const onInput = (): void => search(input.value);
  const onKey = (event: KeyboardEvent): void => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      if (panel !== null) {
        event.preventDefault();
        close();
      }
      return;
    }
    if (
      searching ||
      input.value.trim() !== query ||
      (options.context === undefined ? undefined : JSON.stringify(options.context())) !== contextAtQuery
    )
      return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (visible.length === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      active = (active + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length;
      paint();
    } else if (event.key === 'Enter' && visible[active] !== undefined) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const hit = visible[active]!; // checked in the condition above
      if (hit.contractGroup) {
        expanded = hit;
        active = 0;
        paint();
      } else select(hit);
    }
  };
  const onBlur = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null | undefined;
    if (!inline && (!next || panel?.contains(next) !== true)) close();
  };
  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKey);
  input.addEventListener('blur', onBlur);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('aria-expanded', 'false');
  const offSymbol = ctx.bus.on('symbol', close);
  const offInterval = ctx.bus.on('interval', close);
  return {
    open: (value?: string) => {
      if (destroyed) return;
      input.focus();
      if (value !== undefined) input.value = value;
      if (inline || input.value.trim() !== '') search(input.value);
    },
    canCommitRaw: () => !searching && visible.length === 0,
    close,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      close();
      offSymbol();
      offInterval();
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKey);
      input.removeEventListener('blur', onBlur);
    },
  };
}

/** Rules to add to the widget's shared stylesheet or a custom host stylesheet. */
export const SYMBOL_PICKER_CSS = `
.oac-widget .oac-symbol-picker{min-width:250px;max-width:min(420px,calc(100vw - 24px))}
.oac-widget .oac-symbol-picker__categories{display:flex;gap:4px;overflow-x:auto;padding:5px 7px;scrollbar-color:var(--oac-sb-thumb) var(--oac-panel);scrollbar-width:thin}
.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar{height:6px}
.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-track{background:var(--oac-panel)}
.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-thumb{background:var(--oac-sb-thumb);border-radius:3px}
.oac-widget .oac-symbol-picker__categories::-webkit-scrollbar-thumb:hover{background:var(--oac-sb-thumb-hover)}
.oac-widget .oac-symbol-picker__categories:empty{display:none}
.oac-widget .oac-symbol-picker__category,.oac-widget .oac-symbol-picker__back{background:transparent;border:0;color:inherit;cursor:pointer;padding:4px 7px;font:inherit}
.oac-widget .oac-symbol-picker__category[aria-pressed=true]{background:var(--oac-elev);border-radius:4px}
.oac-widget .oac-symbol-picker__row{display:flex;align-items:center;gap:7px;width:100%;text-align:left}
.oac-widget .oac-symbol-picker__symbol{flex:none;font-weight:600;color:var(--oac-tx)}
.oac-widget .oac-symbol-picker__name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.oac-widget .oac-symbol-picker__exchange{flex:none;margin-left:auto;color:var(--oac-faint);font-size:11px}
.oac-widget .oac-symbol-picker__match{background:transparent;color:var(--oac-acc);font-weight:600}
.oac-widget .oac-symbol-picker__icon{width:18px;height:18px;object-fit:contain}
.oac-widget .oac-symbol-picker__group{margin-left:auto;opacity:.7}
.oac-widget .oac-symbol-picker--inline{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0;max-width:none}
.oac-widget .oac-symbol-picker--inline .oac-menu__body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain}
.oac-widget .oac-symbol-picker__columns{display:flex;gap:12px;padding:8px 20px 6px;color:var(--oac-mut);font-size:11px;text-transform:uppercase;letter-spacing:.3px}
.oac-widget .oac-symbol-picker__columns>span{font-weight:400;color:inherit;font-size:inherit}
.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__row{gap:12px;min-height:40px;padding:0 20px;border-radius:0;border-bottom:1px solid var(--oac-bd-soft);font-size:13px}
.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__row .oac-symbol-picker__symbol{width:64px;font-size:14px}
.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__name{color:var(--oac-tx)}
.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__exchange{font-size:12px}
.oac-widget .oac-symbol-picker__columns>.oac-symbol-picker__symbol{width:64px}
.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__empty,.oac-widget .oac-symbol-picker--inline .oac-symbol-picker__status{padding:12px 20px}
.oac-widget .oac-symbol-picker__empty,.oac-widget .oac-symbol-picker__status{padding:9px;color:var(--oac-mut)}
`;
