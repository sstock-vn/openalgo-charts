/**
 * Zoom to a box: once armed, a drag across the chart shows the span it takes
 * and its release fits that span of time to the plot, then the mode ends.
 * With `price` the box is a rectangle and its prices fit the plot as well.
 * Each zoom keeps the view it left, so a zoom out walks back the way it came.
 *
 * It rides the chart element rather than the drawing controller: the press
 * is taken in the capture phase, so the chart never starts a pan under it,
 * and nothing it does enters the drawing model or its undo history.
 */
import type { LogicalRange, PriceRange } from '@sstock/charts';
import { h, type WidgetContext } from './context';

/** A press that travels less than this is a click, and zooms nothing. */
const SLOP = 4;

export interface ZoomBox {
  armed(): boolean;
  setArmed(on: boolean): void;
  /** Whether a zoom out has a view to go back to. */
  canZoomOut(): boolean;
  zoomOut(): void;
  destroy(): void;
}

export const ZOOM_BOX_CSS = `
.oac-widget .oac-zoom-on { cursor: crosshair; }
.oac-widget .oac-zoom-box { position: absolute; top: 0; bottom: 0; pointer-events: none; z-index: 4;
  background: var(--oac-on-bg); border-left: 1px solid var(--oac-acc); border-right: 1px solid var(--oac-acc); }
.oac-widget .oac-zoom-box--rect { bottom: auto; border: 1px solid var(--oac-acc); }
`;

/** A view a zoom left: its bars, and with a price zoom the price axis as it stood. */
interface View {
  range: LogicalRange;
  price?: { range: PriceRange; auto: boolean } | undefined;
}

/** `onChange` hears each arming, disarming, zoom and zoom out, for the controls that show them. */
export function createZoomBox(ctx: WidgetContext, target: HTMLElement, onChange: () => void, price = false): ZoomBox {
  const doc = ctx.document;
  const chart = ctx.chart;
  const back: View[] = [];
  let armed = false;
  let start: number | null = null;
  let startY = 0;
  let box: HTMLElement | null = null;

  /** Plot-local x of a pointer event, held inside the plot. */
  const plotX = (e: PointerEvent): number | null => {
    const rect = chart.plotRect(chart.primaryPaneIndex());
    const at = target.getBoundingClientRect();
    if (rect === null) return null;
    return Math.min(Math.max(e.clientX - at.left - rect.left, 0), rect.width);
  };
  /** Container y of a pointer event, held inside the price pane's plot. */
  const plotY = (e: PointerEvent): number => {
    const rect = chart.plotRect(chart.primaryPaneIndex());
    const y = e.clientY - target.getBoundingClientRect().top;
    return rect === null ? y : Math.min(Math.max(y, rect.top), rect.top + rect.height);
  };
  const paint = (x0: number, x1: number, y1: number): void => {
    const rect = chart.plotRect(chart.primaryPaneIndex());
    if (rect === null) return;
    if (box === null) {
      box = h(doc, 'div', 'oac-zoom-box' + (price ? ' oac-zoom-box--rect' : ''));
      target.appendChild(box);
    }
    box.style.left = `${rect.left + Math.min(x0, x1)}px`;
    box.style.width = `${Math.abs(x1 - x0)}px`;
    if (price) {
      box.style.top = `${Math.min(startY, y1)}px`;
      box.style.height = `${Math.abs(y1 - startY)}px`;
    }
  };
  /** Fit the prices between two container ys to the plot, keeping the axis as it was for a zoom out. */
  const zoomPrices = (y0: number, y1: number): View['price'] => {
    // Without bars the axis holds an earlier range: a zoom there would pin the next bars to it.
    const scale = chart.primaryBars().length > 0 ? chart.primarySeries()?.priceScale() : undefined;
    const a = chart.coordinateToPrice(y0),
      b = chart.coordinateToPrice(y1);
    if (scale === undefined || a === null || b === null || a === b) return undefined;
    const was = { range: scale.priceRange(), auto: scale.autoScale };
    scale.setAutoScale(false);
    scale.setPriceRange({ min: Math.min(a, b), max: Math.max(a, b) });
    return was;
  };
  const clear = (): void => {
    box?.remove();
    box = null;
    start = null;
  };

  const onDown = (e: Event): void => {
    const pe = e as PointerEvent;
    if (!armed || pe.button !== 0) return;
    const x = plotX(pe);
    if (x === null) return;
    pe.stopPropagation();
    pe.preventDefault();
    start = x;
    startY = plotY(pe);
    doc.addEventListener('pointermove', onMove, true);
    doc.addEventListener('pointerup', onUp, true);
  };
  const onMove = (e: Event): void => {
    const x = plotX(e as PointerEvent);
    if (start === null || x === null) return;
    e.stopPropagation();
    if (Math.abs(x - start) > SLOP) paint(start, x, plotY(e as PointerEvent));
  };
  const onUp = (e: Event): void => {
    doc.removeEventListener('pointermove', onMove, true);
    doc.removeEventListener('pointerup', onUp, true);
    const x = plotX(e as PointerEvent);
    const from = start;
    clear();
    if (from === null || x === null || Math.abs(x - from) <= SLOP) return;
    e.stopPropagation();
    const ts = chart.timeScale;
    const view: View = { range: chart.getVisibleLogicalRange() };
    const y = plotY(e as PointerEvent);
    // The time range set next repaints the chart, with the price axis manual by then.
    if (price && Math.abs(y - startY) > SLOP) view.price = zoomPrices(startY, y);
    back.push(view);
    // The bars the box ends on show whole, half a bar to spare on each side:
    // fitting the box's own edges put those bars' centres on the plot's edges,
    // so the last bar the box took was cut in half.
    const i0 = Math.round(ts.xToIndex(Math.min(from, x))),
      i1 = Math.round(ts.xToIndex(Math.max(from, x)));
    chart.setVisibleLogicalRange({ from: i0 - 0.5, to: Math.max(i1, i0 + 1) + 0.5 });
    setArmed(false);
  };
  const onKey = (e: Event): void => {
    if ((e as KeyboardEvent).key !== 'Escape' || !armed) return;
    e.stopPropagation();
    setArmed(false);
  };

  const setArmed = (on: boolean): void => {
    if (armed === on) return;
    armed = on;
    target.classList.toggle('oac-zoom-on', on);
    if (on) {
      ctx.draw.setTool(null);
      doc.addEventListener('keydown', onKey, true);
    } else {
      clear();
      doc.removeEventListener('keydown', onKey, true);
    }
    onChange();
  };

  target.addEventListener('pointerdown', onDown, true);
  // A drawing tool armed from anywhere ends the zoom: one mode at a time.
  const offTool = chart.on('draw:tool', (p) => {
    if ((p as { tool: string | null }).tool !== null) setArmed(false);
  });

  return {
    armed: () => armed,
    setArmed,
    canZoomOut: () => back.length > 0,
    zoomOut: () => {
      const view = back.pop();
      const scale = chart.primarySeries()?.priceScale();
      if (view?.price !== undefined && scale !== undefined) {
        if (view.price.auto) scale.setAutoScale(true);
        else scale.setPriceRange(view.price.range);
      }
      if (view !== undefined) chart.setVisibleLogicalRange(view.range);
      onChange();
    },
    destroy: () => {
      setArmed(false);
      offTool();
      target.removeEventListener('pointerdown', onDown, true);
      doc.removeEventListener('pointermove', onMove, true);
      doc.removeEventListener('pointerup', onUp, true);
    },
  };
}
