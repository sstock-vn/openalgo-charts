/**
 * Painting the marks primitives put on the axes (`IPrimitive.axisMarks`): price
 * tags and a band in the price strip of their own pane, date pills and a band
 * on the time strip under the bottom pane. Both go on the overlay canvas before
 * the crosshair, whose readouts are painted last and win where they meet; a
 * mark the crosshair tag would cut in half is left out rather than half shown.
 */
import type { AxisMarks } from '../primitives/axis-marks';
import { DEFAULT_TIMEZONE, formatZonedCrosshairLabel } from '../feed/time';

/** What the marks read off the scales, kept structural so this module stays out of the pane's type graph. */
type PriceScale = { priceToY(price: number): number; format(price: number): string };
type TimeScale = { indexToX(index: number): number };
type DataLayer = { timeToIndexFloat(time: number): number };
type ChartTheme = { background: string };

/**
 * The axis renderers the marks paint with: the crosshair's own tag and pill,
 * handed in by the pane, which already imports them, so this module does not
 * join the render modules' import cycle with the pane.
 */
export interface MarkPainters<S> {
  tag(g: CanvasRenderingContext2D, text: string, x: number, y: number, dpr: number, bg: string, fg: string, anchor: 'right', style: S): void;
  tagWidth(g: CanvasRenderingContext2D, text: string, dpr: number, style: S): number;
  tagHeight(dpr: number): number;
  pill(
    g: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    dpr: number,
    look: { background: string; textColor: string; backplate: string },
    style: S,
  ): void;
}
import { reportError } from '../helpers/dispatch';

/** The marks of every primitive that has them; one that throws contributes none. */
export function collectAxisMarks<C, P extends { axisMarks?(rc: C): AxisMarks | null }>(primitives: readonly P[], rc: (p: P) => C): AxisMarks[] {
  const out: AxisMarks[] = [];
  for (const p of primitives) {
    if (p.axisMarks === undefined) continue;
    try {
      const marks = p.axisMarks(rc(p));
      if (marks !== null) out.push(marks);
    } catch (err) {
      reportError(err);
    }
  }
  return out;
}

/**
 * The price marks in one axis strip, already clipped to it: `start` and `end`
 * are its device-px edges, `crossY` the crosshair's media y in this pane.
 */
export function paintPriceMarks<S>(
  g: CanvasRenderingContext2D,
  marks: readonly AxisMarks[],
  scale: PriceScale,
  paint: MarkPainters<S>,
  strip: { start: number; end: number; side: 'left' | 'right' },
  dpr: number,
  axisStyle: S,
  crossY: number | null,
): void {
  const width = strip.end - strip.start;
  for (const m of marks) {
    if (m.priceBand === undefined) continue;
    const a = scale.priceToY(m.priceBand.from) * dpr,
      b = scale.priceToY(m.priceBand.to) * dpr;
    g.fillStyle = m.priceBand.fill;
    g.fillRect(strip.start, Math.min(a, b), width, Math.abs(b - a));
  }
  const half = paint.tagHeight(dpr) / 2;
  for (const m of marks) {
    for (const p of m.prices ?? []) {
      const y = scale.priceToY(p.price) * dpr;
      if (!Number.isFinite(y) || (crossY !== null && Math.abs(crossY * dpr - y) < half * 2)) continue;
      const text = p.text ?? scale.format(p.price);
      const x = strip.side === 'left' ? strip.end - paint.tagWidth(g, text, dpr, axisStyle) : strip.start;
      paint.tag(g, text, x, y, dpr, p.fill, p.ink, 'right', axisStyle);
    }
  }
}

/** The time marks on the bottom pane's time strip, which starts at `top` (media px). */
export function paintTimeMarks<S>(
  g: CanvasRenderingContext2D,
  marks: readonly AxisMarks[],
  paint: MarkPainters<S>,
  at: { timeScale: TimeScale; dataLayer: DataLayer; theme: ChartTheme; top: number; height: number; width: number },
  dpr: number,
  axisStyle: S,
  label: ((time: number) => string) | undefined,
  timezone: string | undefined,
): void {
  const x = (time: number): number => at.timeScale.indexToX(at.dataLayer.timeToIndexFloat(time));
  for (const m of marks) {
    if (m.timeBand === undefined) continue;
    const a = Math.max(0, x(m.timeBand.from)),
      b = Math.min(at.width, x(m.timeBand.to));
    if (!(b > a)) continue;
    g.fillStyle = m.timeBand.fill;
    g.fillRect(a * dpr, at.top * dpr, (b - a) * dpr, at.height * dpr);
  }
  // A mark from a drawing drawn in every pane comes once from each; one pill is enough.
  const seen = new Set<string>();
  for (const m of marks) {
    for (const t of m.times ?? []) {
      const key = `${t.time}|${t.fill}|${t.text ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const cx = x(t.time);
      if (!Number.isFinite(cx) || cx < 0 || cx > at.width) continue;
      const text = t.text ?? (label ? label(t.time) : formatZonedCrosshairLabel(t.time, timezone ?? DEFAULT_TIMEZONE));
      paint.pill(g, text, cx * dpr, at.top * dpr, dpr, { background: t.fill, textColor: t.ink, backplate: at.theme.background }, axisStyle);
    }
  }
}
