import type { Chart } from './chart';
import { InvalidationLevel } from './invalidate-mask';
import type { PriceAxisSlot } from '../model/price-axis-layout';

/** The members of the chart an axis double-click reads and drives. */
export interface AxisDoubleClickHost {
  readonly _width: Chart['_width'];
  readonly _leftAxisWidth: Chart['_leftAxisWidth'];
  readonly _rightAxisWidth: Chart['_rightAxisWidth'];
  readonly _timeAxisHeight: Chart['_timeAxisHeight'];
  readonly _timeScale: Chart['_timeScale'];
  readonly _navigation: Chart['_navigation'];
  readonly _motion: Chart['_motion'];
  _hasFitContent: Chart['_hasFitContent'];
  _bottomPaneIndex: Chart['_bottomPaneIndex'];
  _fitDefaultView: Chart['_fitDefaultView'];
  _emitViewportIfMoved: Chart['_emitViewportIfMoved'];
  setPriceAxisAutoFit: Chart['setPriceAxisAutoFit'];
  invalidate: Chart['invalidate'];
}

/**
 * A double-click on an axis resets that axis alone: a price axis goes back to
 * auto-fit, the time axis to the default view, and the other axes keep what
 * the user set. Returns false when the press was on a plot, which the caller
 * then handles with the plot's action.
 */
export function axisDoubleClick(
  host: AxisDoubleClickHost,
  p: { x: number; pane: number; localY: number; paneHeight: number },
  slot: PriceAxisSlot | undefined,
): boolean {
  const onRightAxis = p.x >= host._width - host._rightAxisWidth;
  // The time axis spans the full width but the bottom-right corner, which is the price axis'.
  if (p.pane === host._bottomPaneIndex() && p.localY >= p.paneHeight - host._timeAxisHeight && !onRightAxis) {
    if (host._navigation.zoomEnabled === false) return true;
    host._motion._stopNavigationMotion();
    const before = host._timeScale.visibleRange();
    host._hasFitContent = host._fitDefaultView();
    host.invalidate((m) => m.invalidateGlobal(InvalidationLevel.Full));
    host._emitViewportIfMoved(before);
    return true;
  }
  if (p.x >= host._leftAxisWidth && p.x < host._width - host._rightAxisWidth) return false;
  if (slot) host.setPriceAxisAutoFit(p.pane, slot.scaleId, true);
  return true;
}
