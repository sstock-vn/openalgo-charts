/** Wheel deltas arrive in CSS pixels, lines or pages, depending on the device. */
export function wheelPixels(event: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode'>, width: number, height: number): { x: number; y: number } {
  const unit = event.deltaMode;
  const x = event.deltaX ?? 0;
  const y = event.deltaY ?? 0;
  return {
    x: Number.isFinite(x) ? x * (unit === 1 ? 16 : unit === 2 ? width : 1) : 0,
    y: Number.isFinite(y) ? y * (unit === 1 ? 16 : unit === 2 ? height : 1) : 0,
  };
}

/** Preserve the established 100 px mouse notch while allowing finer trackpad input. */
export function wheelLogFactor(delta: number): number {
  return Math.max(-2, Math.min(2, (-delta * Math.log(1.1)) / 100));
}

/** What a held key makes of a wheel turn over the plot. */
export interface WheelKeyOptions {
  /** With Shift: scroll through time (`'pan'`, the default) or zoom as an unheld turn does. */
  shift?: 'pan' | 'zoom';
  /** With Ctrl or Cmd, a trackpad pinch included: zoom about the `'cursor'` (default) or about the chart's `zoomAnchor`. */
  ctrl?: 'cursor' | 'anchor';
}

/**
 * What one turn asks for: `pan`, the px to scroll by, or null for a zoom of
 * `zoom` px about the cursor or the anchor. A browser may turn a Shift wheel
 * sideways itself, so with Shift the distance is read from whichever way it came.
 */
export function routeWheel(
  event: Pick<WheelEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>,
  delta: { x: number; y: number },
  onAxis: boolean,
  keys: WheelKeyOptions,
): { pan: number | null; zoom: number; aboutCursor: boolean } {
  const held = event.ctrlKey || event.metaKey;
  const shiftZooms = event.shiftKey && keys.shift === 'zoom';
  const sideways = event.shiftKey ? !shiftZooms : Math.abs(delta.x) > Math.abs(delta.y);
  return {
    pan: !onAxis && !held && sideways ? (event.shiftKey && delta.x === 0 ? delta.y : delta.x) : null,
    zoom: shiftZooms && delta.y === 0 ? delta.x : delta.y,
    aboutCursor: held && keys.ctrl !== 'anchor',
  };
}
