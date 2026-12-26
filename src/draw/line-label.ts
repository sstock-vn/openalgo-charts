/**
 * A line's own label: one block of text centred on the segment its two
 * anchors span, turned to the segment's angle and kept upright, sitting above
 * it, on it or below it. The painter and `labelFrame` share one layout, so an
 * inline editor laid over the frame covers exactly the painted text.
 */
import type { DrawContext, Drawing, LabelFrame, ScreenPoint } from './types';
import { fontOf, LINE_GAP, measureContext, TEXT_SIZE, textOf } from './tool-paint';

/** Clearance between the stroke's edge and the text, in media px. */
const GAP = 4;
/** The layer's own stroke width when a drawing sets none (layer.ts). */
const STROKE = 1.5;

/**
 * Where the label of the segment from `a` to `b` goes, in the px of `a` and `b` at
 * ratio `d`: its centre, size and angle. `measure` sizes the text; `null`
 * estimates it from the character count, and leaving it out uses the shared
 * probe canvas. An empty label still has a frame (one empty line), which is
 * where an editor opens on it.
 */
export function lineLabelFrame(
  a: ScreenPoint, b: ScreenPoint, drawing: Drawing, d = 1, measure?: CanvasRenderingContext2D | null,
): LabelFrame {
  const t = textOf(drawing);
  const size = (t.fontSize ?? TEXT_SIZE) * d;
  const lines = t.value.split('\n');
  const probe = measure === undefined ? measureContext() : measure;
  if (probe !== null) probe.font = fontOf(t, size);
  let width = 0;
  for (const l of lines) width = Math.max(width, probe === null ? l.length * size * 0.6 : probe.measureText(l).width);
  const height = lines.length * size * LINE_GAP;
  // Upright: a segment drawn right to left reads the same way as one drawn left to right.
  let angle = Math.atan2(b.y - a.y, b.x - a.x);
  if (angle > Math.PI / 2) angle -= Math.PI;
  else if (angle <= -Math.PI / 2) angle += Math.PI;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const v = t.valign ?? 'top';
  const across = v === 'middle' ? 0
    : (height / 2 + GAP * d + (drawing.style.lineWidth ?? STROKE) * d / 2) * (v === 'top' ? -1 : 1);
  const align = t.align ?? 'center';
  const half = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) / 2 - width / 2);
  const along = align === 'left' ? -half : align === 'right' ? half : 0;
  // Along runs on the text's own x axis (cos, sin), across on its own y axis (-sin, cos).
  return {
    x: (a.x + b.x) / 2 + cos * along - sin * across,
    y: (a.y + b.y) / 2 + sin * along + cos * across,
    width, height, angle, align,
  };
}

/** Paint the label of the segment from `a` to `b` (device px). An empty label paints nothing. */
export function lineLabel(c: DrawContext, a: ScreenPoint, b: ScreenPoint): void {
  const t = textOf(c.drawing);
  if (t.value === '') return;
  const { ctx } = c;
  ctx.save();
  const f = lineLabelFrame(a, b, c.drawing, c.rc.dpr, ctx);
  ctx.setLineDash([]);
  ctx.fillStyle = t.color ?? c.style.color;
  ctx.textBaseline = 'top';
  ctx.textAlign = f.align;
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  const lines = t.value.split('\n');
  const lineHeight = f.height / lines.length;
  const x = f.align === 'left' ? -f.width / 2 : f.align === 'right' ? f.width / 2 : 0;
  lines.forEach((line, i) => ctx.fillText(line, x, -f.height / 2 + i * lineHeight));
  ctx.restore();
}

/**
 * `text`, dimmed, in the label's place on a selected drawing that has none:
 * `frame` is in media px, laid out for `text` itself.
 */
export function labelPlaceholder(
  ctx: CanvasRenderingContext2D, dpr: number, frame: LabelFrame, text: string, drawing: Drawing, color: string,
): void {
  const t = textOf(drawing);
  ctx.save();
  ctx.globalAlpha *= 0.45;
  ctx.setLineDash([]);
  ctx.font = fontOf(t, (t.fontSize ?? TEXT_SIZE) * dpr);
  ctx.fillStyle = t.color ?? color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.translate(frame.x * dpr, frame.y * dpr);
  ctx.rotate(frame.angle);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
