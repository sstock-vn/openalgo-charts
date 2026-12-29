/**
 * "No data", centred in every pane, for an instrument or an interval that has
 * no bars (`emptyState: 'panes'`). The words sit where the reader is looking
 * for the series, and the axes beside them stop quoting the prices of what was
 * charted before: a ladder over an empty plot reads as data that failed to draw.
 */
import { InvalidationLevel } from '@sstock/charts';
import { h, type WidgetContext } from './context';
import { widgetText } from './localization';
import { token as v } from './tokens';

/** Where an interval with no bars is said. An object says it in the panes, with a picture of the host's over the price pane. */
export type WidgetEmptyState = 'status' | 'panes' | { picture(document: Document): Element };

export interface EmptyPanesHandle {
  show(on: boolean): void;
  destroy(): void;
}

/** Mount over `stage`, hidden until `show(true)`. */
export function mountEmptyPanes(ctx: WidgetContext, stage: HTMLElement, state: Exclude<WidgetEmptyState, 'status'>): EmptyPanesHandle {
  const { chart, document } = ctx;
  const picture = typeof state === 'object' ? state.picture(document) : null;
  let layer: HTMLElement | null = null;

  const place = (): void => {
    if (layer === null || chart.isDestroyed) return;
    const main = chart.primaryPaneIndex();
    const shown = chart.panes().flatMap((_, i) => {
      const rect = chart.plotRect(i);
      return rect === null ? [] : [{ rect, main: i === main }];
    });
    while (layer.children.length > shown.length) layer.lastElementChild!.remove();
    while (layer.children.length < shown.length) {
      const notice = h(document, 'div', 'oac-empty-pane');
      // The first one speaks for all of them.
      if (layer.children.length === 0) notice.setAttribute('role', 'status');
      else notice.setAttribute('aria-hidden', 'true');
      const text = h(document, 'span');
      text.textContent = widgetText(ctx, 'No data');
      notice.appendChild(text);
      layer.appendChild(notice);
    }
    shown.forEach(({ rect, main: pictured }, i) => {
      const notice = layer!.children[i] as HTMLElement;
      // One picture, over the price pane: it follows that pane when it moves, and goes while a study's fills the chart.
      if (picture !== null && pictured !== (picture.parentElement === notice)) {
        if (pictured) notice.insertBefore(picture, notice.firstChild);
        else picture.remove();
      }
      const { style } = notice;
      style.left = `${rect.left}px`;
      style.top = `${rect.top}px`;
      style.width = `${rect.width}px`;
      style.height = `${rect.height}px`;
    });
  };
  // An axis the user scaled by hand keeps its range (`PriceScale.reset`).
  const clearAxes = (): void => {
    for (const pane of chart.panes()) for (const scale of pane.scales()) scale.reset();
    chart.invalidate((mask) => mask.invalidateGlobal(InvalidationLevel.Full));
  };
  // `objects:change` is a study arriving with a pane of its own.
  const follow = (
    ['resize', 'layout:change', 'objects:change', 'paneAdded', 'paneRemoved', 'paneMoved', 'paneResized', 'paneCollapsed', 'paneMaximized'] as const
  ).map((event) => chart.on(event, place));

  return {
    show: (on) => {
      if (!on) {
        layer?.remove();
        layer = null;
        return;
      }
      if (layer === null) {
        layer = h(document, 'div', 'oac-empty-panes');
        stage.appendChild(layer);
      }
      clearAxes();
      place();
    },
    destroy: () => {
      for (const off of follow) off();
      layer?.remove();
      layer = null;
    },
  };
}

/** Laid over the plots and out of the pointer's way, so the crosshair and the menus work as ever. */
export const EMPTY_PANES_CSS = `
.oac-widget .oac-empty-panes { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
.oac-widget .oac-empty-pane { position: absolute; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 8px; overflow: hidden; color: ${v('mut')}; font-size: 14px; }
`;
