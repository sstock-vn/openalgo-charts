/**
 * What drawings put on the axes (`IPrimitive.axisMarks`, painted by the pane):
 * a selected drawing's anchor prices and times with a band between, when the
 * selection look asks for them, and the marks a drawing keeps whether
 * selected or not (`priceTag: 'axis'`, `showTime`), in its own colour. Text is
 * left to the pane, which formats it as the crosshair readout.
 */
import type { AxisMarks, PrimitiveRenderContext } from '@sstock/charts';
import type { Drawing, DrawingSelectionStyle, DrawingTool } from './types';
import { getDrawingTool, hasDrawingTool } from './registry';
import { contrastText, withAlpha } from '../render/pill';

type Mark = { fill: string; ink: string };
type Marks = { prices: Array<{ price: number } & Mark>; times: Array<{ time: number } & Mark> };

/** The prices and times a drawing names on the axes: its tool's choice, else every anchor's. */
function axisAnchorsOf(d: Drawing, theme: PrimitiveRenderContext['theme']): ReturnType<NonNullable<DrawingTool['axisAnchors']>> {
  const tool = getDrawingTool(d.tool);
  return tool.axisAnchors?.(d, theme) ?? { prices: d.points.map((p) => p.price), times: d.points.map((p) => p.time) };
}

/** One band over the stretch `values` span, or none for fewer than two distinct values. */
function band(values: readonly number[], fill: string): { from: number; to: number; fill: string } | undefined {
  if (values.length < 2) return undefined;
  const from = Math.min(...values),
    to = Math.max(...values);
  return to > from ? { from, to, fill } : undefined;
}

/** The marks of `drawings` in one layer, or null when there are none. */
export function drawingAxisMarks(
  drawings: readonly Drawing[],
  selected: readonly string[],
  look: DrawingSelectionStyle,
  rc: Pick<PrimitiveRenderContext, 'theme'>,
): AxisMarks | null {
  const sel = new Set(selected);
  const out: Marks = { prices: [], times: [] };
  const fill = look.markFill ?? rc.theme.lineColor;
  const chosen: Mark = { fill, ink: look.markInk ?? rc.theme.lastPriceText };
  const spanned: { prices: number[]; times: number[] } = { prices: [], times: [] };
  for (const d of drawings) {
    // A drawing pinned to the screen has no price or time to name.
    if (d.visible === false || d.space === 'viewport' || !hasDrawingTool(d.tool)) continue;
    // Asked before the anchors are built: most drawings mark neither axis, on every frame.
    const picked = look.axisMarks === true && sel.has(d.id),
      tagged = d.style.priceTag === 'axis',
      timed = d.style.showTime === true;
    if (!picked && !tagged && !timed) continue;
    const at = axisAnchorsOf(d, rc.theme);
    if (picked) {
      at.prices.forEach((price, i) => {
        const own = at.priceColors?.[i];
        out.prices.push({ price, ...(own === undefined ? chosen : { fill: own, ink: contrastText(own) }) });
      });
      for (const time of at.times) out.times.push({ time, ...chosen });
      spanned.prices.push(...at.prices);
      spanned.times.push(...at.times);
      continue;
    }
    const own = d.style.color ?? rc.theme.lineColor;
    const kept: Mark = { fill: own, ink: contrastText(own) };
    if (tagged) for (const price of at.prices) out.prices.push({ price, ...kept });
    if (timed) for (const time of at.times) out.times.push({ time, ...kept });
  }
  if (out.prices.length === 0 && out.times.length === 0) return null;
  const wash = look.bandFill ?? withAlpha(fill, 0.15);
  const priceBand = band(spanned.prices, wash),
    timeBand = band(spanned.times, wash);
  return {
    ...(out.prices.length > 0 ? { prices: out.prices } : {}),
    ...(out.times.length > 0 ? { times: out.times } : {}),
    ...(priceBand === undefined ? {} : { priceBand }),
    ...(timeBand === undefined ? {} : { timeBand }),
  };
}
