/**
 * Where the drawing toolbar sits once a trader has dragged it by its grip
 * (the `'handle'` item), as TradingView's floating toolbar keeps the spot it
 * was put in: across selections, across reloads (in the widget's storage),
 * clamped inside the chart when the chart shrinks.
 */
import type { WidgetStorage } from './widget-storage';

interface Frame { left: number; top: number }

/** The storage name of the spot: the bar's offset from the chart frame's top left corner, in px. */
export const TOOLBAR_SPOT_KEY = 'drawbar-spot';

export interface ToolbarSpot {
  x: number;
  y: number;
}

/** The saved spot, or null when there is none or it is not two finite numbers. */
export function readToolbarSpot(storage: Pick<WidgetStorage, 'get'> | undefined): ToolbarSpot | null {
  const raw = storage?.get(TOOLBAR_SPOT_KEY) as { x?: unknown; y?: unknown } | null | undefined;
  if (raw === null || raw === undefined || typeof raw !== 'object') return null;
  return typeof raw.x === 'number' && typeof raw.y === 'number' && Number.isFinite(raw.x) && Number.isFinite(raw.y) ? { x: raw.x, y: raw.y } : null;
}

/**
 * Drags `bar` by `grip`: a primary-button press, then every move on the
 * document shifts the bar by the pointer's travel through `move(dx, dy)`,
 * and the release hands the result to `done`; a press `ignore` names (a
 * button on the grip) is left alone. Returns the detach.
 */
export function attachToolbarGrip(doc: Document, grip: HTMLElement, move: (dx: number, dy: number) => void, done: () => void,
  ignore: (target: EventTarget | null) => boolean = () => false): () => void {
  let from: { x: number; y: number } | null = null;
  const onMove = (event: Event): void => {
    if (from === null) return;
    const e = event as PointerEvent;
    move(e.clientX - from.x, e.clientY - from.y);
    from = { x: e.clientX, y: e.clientY };
  };
  const onUp = (): void => {
    if (from === null) return;
    from = null;
    doc.removeEventListener('pointermove', onMove);
    doc.removeEventListener('pointerup', onUp);
    done();
  };
  const onDown = (event: Event): void => {
    const e = event as PointerEvent;
    if (e.button !== 0 || ignore(e.target)) return;
    e.preventDefault();
    from = { x: e.clientX, y: e.clientY };
    doc.addEventListener('pointermove', onMove);
    doc.addEventListener('pointerup', onUp);
  };
  grip.addEventListener('pointerdown', onDown);
  return () => {
    grip.removeEventListener('pointerdown', onDown);
    doc.removeEventListener('pointermove', onMove);
    doc.removeEventListener('pointerup', onUp);
  };
}

/**
 * The spot of a bar and its grip in one: `spot()` is null until the bar is
 * dragged or a spot was saved; a drag re-places the bar through `place()` and
 * saves where it ends. A following bar that is dragged stays where it was put
 * from then on, as TradingView's. With no grip, only a saved spot applies.
 */
export function toolbarSpot(opts: {
  doc: Document; storage: WidgetStorage | undefined; grip: HTMLElement | undefined; bar: HTMLElement;
  frame: () => Frame | null; place: () => void;
}): { spot(): ToolbarSpot | null; detach(): void } {
  let spot: ToolbarSpot | null = opts.grip === undefined ? null : readToolbarSpot(opts.storage);
  const detach = opts.grip === undefined ? () => {} : attachToolbarGrip(opts.doc, opts.grip, (dx, dy) => {
    const frame = opts.frame();
    if (frame === null) return;
    const left = parseFloat(opts.bar.style.left) || 0, top = parseFloat(opts.bar.style.top) || 0;
    spot = { x: left + dx - frame.left, y: top + dy - frame.top };
    opts.place();
  }, () => { if (spot !== null) opts.storage?.set(TOOLBAR_SPOT_KEY, spot); });
  return { spot: () => spot, detach };
}
