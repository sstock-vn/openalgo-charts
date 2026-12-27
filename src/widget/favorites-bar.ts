/**
 * The favourites bar (`RailOptions.favoritesBar`): the starred tools in a
 * floating bar over the chart, in place of the pins in the
 * rail. A grip drags it anywhere on the chart, a rail control
 * (`'favorites-bar'`) shows and hides it, and both the spot and the shown
 * state live in the rail's preferences, so they survive a reload.
 */
import { h, type WidgetContext } from './context';
import { attachToolbarGrip } from './drawing-toolbar-spot';
import { chromeGlyph } from './form';
import { widgetText } from './localization';
import { setPressed, type RailBtnSpec, type RailModePrefs } from './rail-controls';
import { addWidgetStyles } from './styles';

/** The bar's gap from the chart's top edge before it is first dragged, in px. */
const TOP_GAP = 8;

const FAVORITES_BAR_CSS = `
.oac-widget .oac-favbar { position: absolute; z-index: 24; display: flex; align-items: center; gap: 2px; padding: 3px;
  background: var(--oac-panel); border: 1px solid var(--oac-bd); border-radius: 9px; box-shadow: var(--oac-shadow); }
.oac-widget .oac-favbar[hidden] { display: none; }
.oac-widget .oac-favbar__grip { align-self: stretch; width: 10px; margin: -3px 0 -3px -3px; cursor: grab; border-radius: 9px 0 0 9px;
  background: repeating-linear-gradient(to bottom, var(--oac-bd) 0 1px, transparent 1px 3px) center / 2px 12px no-repeat; }
.oac-widget .oac-favbar__grip:active { cursor: grabbing; }
.oac-widget .oac-favbar .oac-rail__btn { width: 32px; height: 32px; }
.oac-widget.is-mobile .oac-favbar { display: none; }
`;

export interface FavoritesBarDeps {
  /** False makes every call a no-op: the pins stay in the rail. */
  on: boolean;
  /** The chart element the bar floats over; none means no bar. */
  frame: HTMLElement | undefined;
  prefs(): RailModePrefs;
  save(): void;
  makeBtn(spec: RailBtnSpec): HTMLButtonElement;
}

export interface FavoritesBar {
  /** Put the buttons `make` builds (one per starred tool) in the bar. False, building none, when there is no bar and the rail keeps them. */
  render(make: () => HTMLElement[]): boolean;
  /** The tool buttons in the bar, for the rail's armed state. */
  buttons(): HTMLElement[];
  /** The rail control that shows and hides the bar, or undefined without a bar. */
  control(): HTMLButtonElement | undefined;
  destroy(): void;
}

const NO_BAR: FavoritesBar = { render: () => false, buttons: () => [], control: () => undefined, destroy: () => {} };

/** Mount the favourites bar over `deps.frame`, or a stand-in that leaves the pins to the rail. */
export function mountFavoritesBar(ctx: WidgetContext, deps: FavoritesBarDeps): FavoritesBar {
  const frame = deps.frame;
  if (!deps.on || frame === undefined) return NO_BAR;
  const doc = ctx.document;
  addWidgetStyles(doc, FAVORITES_BAR_CSS);
  const bar = h(doc, 'div', 'oac-favbar', { role: 'toolbar', 'aria-label': widgetText(ctx, 'Favorite drawing tools') });
  const grip = h(doc, 'span', 'oac-favbar__grip', { 'aria-hidden': 'true' });
  grip.title = widgetText(ctx, 'Move');
  const row = h(doc, 'div', 'oac-favbar__tools');
  row.style.display = 'contents';
  bar.append(grip, row);
  // A press on the bar is the bar's: the chart under it must not start a pan or a placement.
  const stop = (e: Event): void => {
    e.stopPropagation();
  };
  bar.addEventListener('pointerdown', stop);
  bar.addEventListener('dblclick', stop);
  frame.appendChild(bar);
  let toggle: HTMLButtonElement | undefined;

  const shown = (): boolean => deps.prefs().favoritesBarHidden !== true;
  /** Keep the bar inside the chart once both have a size. */
  const clamp = (x: number, y: number): { x: number; y: number } => {
    const w = frame.clientWidth - bar.offsetWidth,
      hh = frame.clientHeight - bar.offsetHeight;
    return { x: w > 0 ? Math.min(Math.max(0, x), w) : Math.max(0, x), y: hh > 0 ? Math.min(Math.max(0, y), hh) : Math.max(0, y) };
  };
  const place = (): void => {
    const spot = deps.prefs().favoritesBarSpot ?? { x: Math.max(0, (frame.clientWidth - bar.offsetWidth) / 2), y: TOP_GAP };
    const at = clamp(spot.x, spot.y);
    bar.style.left = `${at.x}px`;
    bar.style.top = `${at.y}px`;
  };
  const paint = (): void => {
    bar.hidden = !shown() || row.childNodes.length === 0;
    if (toggle !== undefined) setPressed(toggle, shown());
    if (!bar.hidden) place();
  };
  const detach = attachToolbarGrip(
    doc,
    grip,
    (dx, dy) => {
      const at = clamp((parseFloat(bar.style.left) || 0) + dx, (parseFloat(bar.style.top) || 0) + dy);
      deps.prefs().favoritesBarSpot = at;
      bar.style.left = `${at.x}px`;
      bar.style.top = `${at.y}px`;
    },
    () => {
      deps.save();
    },
  );

  return {
    render: (make) => {
      row.textContent = '';
      row.append(...make());
      paint();
      return true;
    },
    buttons: () => Array.from(row.childNodes) as HTMLElement[],
    control: () =>
      (toggle ??= deps.makeBtn({
        cls: 'oac-rail__btn--chrome',
        glyphEl: chromeGlyph(doc, 'star'),
        tip: () => ({ title: widgetText(ctx, 'Show favorite drawing tools toolbar'), side: 'right' }),
        onClick: () => {
          if (shown()) deps.prefs().favoritesBarHidden = true;
          else delete deps.prefs().favoritesBarHidden;
          deps.save();
          paint();
        },
      })),
    destroy: () => {
      detach();
      bar.remove();
    },
  };
}
