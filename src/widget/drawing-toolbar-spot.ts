/**
 * Where the drawing toolbar sits once a trader has dragged it by its grip
 * (the `'handle'` item): it keeps the spot it was dropped at, across
 * selections, across reloads (in the widget's storage), clamped inside the
 * chart when the chart shrinks.
 */
import { isRecord } from '../helpers/validate';
import type { WidgetStorage } from './widget-storage';

interface Frame {
  left: number;
  top: number;
}

/** The storage name of the spot: the bar's offset from the chart frame's top left corner, in px. */
export const TOOLBAR_SPOT_KEY = 'drawbar-spot';

export interface ToolbarSpot {
  x: number;
  y: number;
}

/** A stored spot as a fresh record, or null when it is not two finite numbers. */
export function readSpot(raw: unknown): ToolbarSpot | null {
  if (!isRecord(raw)) return null;
  const { x, y } = raw;
  return typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/** The drawing toolbar's saved spot, or null when there is none. */
export function readToolbarSpot(storage: Pick<WidgetStorage, 'get'> | undefined): ToolbarSpot | null {
  return readSpot(storage?.get(TOOLBAR_SPOT_KEY));
}

/**
 * Drags `bar` by `grip`: a primary-button press, then every move on the
 * document shifts the bar by the pointer's travel through `move(dx, dy)`,
 * and the release hands the result to `done`. Returns the detach.
 */
export function attachToolbarGrip(doc: Document, grip: HTMLElement, move: (dx: number, dy: number) => void, done: () => void): () => void {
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
    if (e.button !== 0) return;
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
 * from then on. With no grip, only a saved spot applies.
 */
export function toolbarSpot(opts: {
  doc: Document;
  storage: WidgetStorage | undefined;
  grip: HTMLElement | undefined;
  bar: HTMLElement;
  frame: () => Frame | null;
  place: () => void;
}): { spot(): ToolbarSpot | null; detach(): void } {
  let spot: ToolbarSpot | null = opts.grip === undefined ? null : readToolbarSpot(opts.storage);
  const detach =
    opts.grip === undefined
      ? () => {}
      : attachToolbarGrip(
          opts.doc,
          opts.grip,
          (dx, dy) => {
            const frame = opts.frame();
            if (frame === null) return;
            const left = parseFloat(opts.bar.style.left) || 0,
              top = parseFloat(opts.bar.style.top) || 0;
            spot = { x: left + dx - frame.left, y: top + dy - frame.top };
            opts.place();
          },
          () => {
            if (spot !== null) opts.storage?.set(TOOLBAR_SPOT_KEY, spot);
          },
        );
  return { spot: () => spot, detach };
}
