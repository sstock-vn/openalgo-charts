/**
 * Zoom to a box: once armed, a drag across the chart shows the span it takes
 * and its release fits that span of time to the plot, then the mode ends.
 * Each zoom keeps the view it left, so a zoom out walks back the way it came.
 *
 * It rides the chart element rather than the drawing controller: the press
 * is taken in the capture phase, so the chart never starts a pan under it,
 * and nothing it does enters the drawing model or its undo history.
 */
import type { LogicalRange } from 'openalgo-charts';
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
`;

/** `onChange` hears each arming, disarming, zoom and zoom out, for the controls that show them. */
export function createZoomBox(ctx: WidgetContext, target: HTMLElement, onChange: () => void): ZoomBox {
  const doc = ctx.document;
  const chart = ctx.chart;
  const back: LogicalRange[] = [];
  let armed = false;
  let start: number | null = null;
  let box: HTMLElement | null = null;

  /** Plot-local x of a pointer event, held inside the plot. */
  const plotX = (e: PointerEvent): number | null => {
    const rect = chart.plotRect(chart.primaryPaneIndex());
    const at = target.getBoundingClientRect();
    if (rect === null) return null;
    return Math.min(Math.max(e.clientX - at.left - rect.left, 0), rect.width);
  };
  const paint = (x0: number, x1: number): void => {
    const rect = chart.plotRect(chart.primaryPaneIndex());
    if (rect === null) return;
    if (box === null) { box = h(doc, 'div', 'oac-zoom-box'); target.appendChild(box); }
    box.style.left = `${rect.left + Math.min(x0, x1)}px`;
    box.style.width = `${Math.abs(x1 - x0)}px`;
  };
  const clear = (): void => { box?.remove(); box = null; start = null; };

  const onDown = (e: Event): void => {
    const pe = e as PointerEvent;
    if (!armed || pe.button !== 0) return;
    const x = plotX(pe);
    if (x === null) return;
    pe.stopPropagation();
    pe.preventDefault();
    start = x;
    doc.addEventListener('pointermove', onMove, true);
    doc.addEventListener('pointerup', onUp, true);
  };
  const onMove = (e: Event): void => {
    const x = plotX(e as PointerEvent);
    if (start === null || x === null) return;
    e.stopPropagation();
    if (Math.abs(x - start) > SLOP) paint(start, x);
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
    back.push(chart.getVisibleLogicalRange());
    // The bars the box ends on show whole, half a bar to spare on each side:
    // fitting the box's own edges put those bars' centres on the plot's edges,
    // so the last bar the box took was cut in half.
    const i0 = Math.round(ts.xToIndex(Math.min(from, x))), i1 = Math.round(ts.xToIndex(Math.max(from, x)));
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
    if (on) { ctx.draw.setTool(null); doc.addEventListener('keydown', onKey, true); }
    else { clear(); doc.removeEventListener('keydown', onKey, true); }
    onChange();
  };

  target.addEventListener('pointerdown', onDown, true);
  // A drawing tool armed from anywhere ends the zoom: one mode at a time.
  const offTool = chart.on('draw:tool', (p) => { if ((p as { tool: string | null }).tool !== null) setArmed(false); });

  return {
    armed: () => armed,
    setArmed,
    canZoomOut: () => back.length > 0,
    zoomOut: () => {
      const range = back.pop();
      if (range !== undefined) chart.setVisibleLogicalRange(range);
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
