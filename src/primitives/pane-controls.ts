/**
 * The controls a pane carries besides its legend rows: the row that counts the
 * studies and folds their legends, and below it in this file the buttons of the
 * pane under the pointer, in its top right corner
 * (`paneControls: 'corner'`), and the two of the price axis under it, at the
 * foot of its strip (`axisChrome.priceButtons`).
 *
 * One primitive for the whole chart, moved to the pane the pointer is on: only
 * one pane is ever pointed at, and a set per pane would be a primitive on every
 * pane of every chart for something seen on one. It asks for its state at each
 * paint, so a pane folded or moved from elsewhere never leaves it stale.
 */
import type { PriceScale } from '../scale/price-scale';
import type { IPrimitive, PrimitiveHit, PrimitiveHost, PrimitiveRenderContext } from './primitive';
import { withAlpha } from '../render/pill';
import { drawGlyph, PaneLegend, type PaneLegendAction } from './pane-legend';
import { mix } from './time-navigator';

/** What the buttons act on now. Null while there is nothing to offer. */
export interface PaneControlsState {
  paneIndex: number;
  actions: readonly PaneLegendAction[];
  collapsed: boolean;
  maximized: boolean;
  /** The price axis the pointer is on, in place of the pane's own buttons. */
  axis: { x: number; width: number; scale: PriceScale } | null;
}

/**
 * Whether an axis is where a fit would put it. An oscillator's declared range
 * (0 to 100) is its fit and is held rather than measured, so `autoScale` alone
 * would show the button off on a pane nobody has touched.
 */
export function axisFitted(scale: PriceScale): boolean {
  const fixed = scale.fixedRange,
    now = scale.priceRange();
  return scale.autoScale || (fixed !== null && fixed.min === now.min && fixed.max === now.max);
}

/** Square side of a pane button, and of an axis button, in media px. */
const PANE_BTN = 24;
const AXIS_BTN = 20;
const GAP = 4;
const EDGE = 6;

interface Box {
  id: string;
  x: number;
  y: number;
  size: number;
}

export class PaneControls implements IPrimitive {
  private readonly _state: () => PaneControlsState | null;
  private _host: PrimitiveHost | null = null;
  private _boxes: Box[] = [];

  public constructor(state: () => PaneControlsState | null) {
    this._state = state;
  }

  public attached(host: PrimitiveHost): void {
    this._host = host;
  }
  public detached(): void {
    this._host = null;
    this._boxes = [];
  }
  public zOrder(): 'top' {
    return 'top';
  }
  public refresh(): void {
    this._host?.requestUpdate();
  }

  public draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void {
    this._boxes = [];
    const state = this._state();
    if (state === null) return;
    ctx.save();
    if (state.axis !== null) this._drawAxis(ctx, rc, state, state.axis);
    else this._drawPane(ctx, rc, state);
    ctx.restore();
  }

  private _drawPane(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, state: PaneControlsState): void {
    // A folded pane is one legend row tall, so the buttons shrink to fit it.
    const size = Math.min(PANE_BTN, rc.plotHeight - 2);
    const fits = Math.floor((rc.plotWidth - EDGE * 2 + GAP) / (size + GAP));
    if (size <= 0 || fits <= 0) return;
    const actions = state.actions.slice(-fits);
    const top = Math.min(EDGE, (rc.plotHeight - size) / 2);
    actions.forEach((action, i) => {
      const box = { id: `pane:${state.paneIndex}::${action}`, x: rc.plotWidth - EDGE - (actions.length - i) * (size + GAP) + GAP, y: top, size };
      this._plate(ctx, rc, box, false);
      ctx.fillStyle = rc.theme.axisText;
      const { dpr } = rc;
      drawGlyph(ctx, action, (box.x + size / 2) * dpr, (box.y + size / 2) * dpr, size * 0.6, dpr, state);
    });
  }

  private _drawAxis(
    ctx: CanvasRenderingContext2D,
    rc: PrimitiveRenderContext,
    state: PaneControlsState,
    axis: NonNullable<PaneControlsState['axis']>,
  ): void {
    const { dpr } = rc;
    if (axis.width < AXIS_BTN * 2 + GAP || rc.plotHeight < AXIS_BTN + EDGE * 2) return;
    const buttons = [
      { action: 'autoFit', text: 'A', on: axisFitted(axis.scale) },
      { action: 'log', text: 'L', on: axis.scale.options.mode === 'logarithmic' },
    ];
    const left = axis.x + (axis.width - AXIS_BTN * 2 - GAP) / 2;
    ctx.font = `500 ${11 * dpr}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    buttons.forEach(({ action, text, on }, i) => {
      const box = {
        id: `axis:${state.paneIndex}::${action}`,
        x: left + i * (AXIS_BTN + GAP),
        y: rc.plotHeight - EDGE - AXIS_BTN,
        size: AXIS_BTN,
      };
      this._plate(ctx, rc, box, on);
      ctx.fillStyle = on ? rc.theme.background : rc.theme.axisText;
      ctx.fillText(text, (box.x + AXIS_BTN / 2) * dpr, (box.y + AXIS_BTN / 2) * dpr);
    });
  }

  /** Opaque, as the time navigator's: a series showing through a glyph reads as a fault. One that is on is inverted. */
  private _plate(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, box: Box, on: boolean): void {
    this._boxes.push(box);
    const { dpr, theme } = rc;
    const tint = rc.hoverId === box.id ? 0.1 : 0;
    const [plate, ink] = on ? [theme.axisText, theme.background] : [theme.background, theme.axisText];
    ctx.beginPath();
    ctx.roundRect(box.x * dpr, box.y * dpr, box.size * dpr, box.size * dpr, 4 * dpr);
    ctx.fillStyle = tint === 0 ? plate : mix(plate, ink, tint);
    ctx.fill();
    ctx.strokeStyle = theme.axisLine;
    ctx.lineWidth = Math.max(1, Math.round(dpr));
    ctx.stroke();
  }

  public hitTest(x: number, y: number): PrimitiveHit | null {
    const box = this._boxes.find((b) => x >= b.x && x < b.x + b.size && y >= b.y && y < b.y + b.size);
    return box === undefined ? null : { externalId: box.id, zOrder: 'top', distance: 0, cursor: 'pointer' };
  }
}

export const INDICATOR_LEGEND_TOGGLE = 'indicator-legend::toggle';

interface ToggleOptions {
  count: number;
  collapsed: boolean;
  left: number;
  top: number;
  height: number;
  /** The host's wording of the row; the default is used when absent. */
  label?: ((count: number) => string) | undefined;
}

/** Internal chart control. Its label and hit area never depend on hover or readout switches. */
export class IndicatorLegendToggle implements IPrimitive {
  private _host: PrimitiveHost | null = null;
  private _bounds: { x: number; y: number; width: number; height: number } | null = null;
  private _options: ToggleOptions = { count: 0, collapsed: false, left: 8, top: 6, height: 18 };

  public attached(host: PrimitiveHost): void {
    this._host = host;
  }
  public detached(): void {
    this._host = null;
    this._bounds = null;
  }
  public zOrder(): 'top' {
    return 'top';
  }
  public setOptions(options: ToggleOptions): void {
    if (Object.keys(options).every((key) => options[key as keyof ToggleOptions] === this._options[key as keyof ToggleOptions])) return;
    this._options = options;
    this._bounds = null;
    this._host?.requestUpdate();
  }

  public draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void {
    this._bounds = null;
    const o = this._options,
      dpr = rc.dpr,
      height = o.height;
    if (o.count === 0 || rc.plotWidth < 18 || o.top < 0 || o.top + height > rc.plotHeight) return;
    ctx.save();
    ctx.font = `500 ${11 * dpr}px ui-sans-serif, system-ui, sans-serif`;
    let label = o.label?.(o.count) ?? `Indicators ${o.count}`;
    if (ctx.measureText(label).width / dpr + 24 > rc.plotWidth) label = String(o.count);
    const width = Math.min(rc.plotWidth, ctx.measureText(label).width / dpr + 24);
    const x = Math.max(0, Math.min(o.left, rc.plotWidth - width)),
      y = o.top;
    this._bounds = { x, y, width, height };
    ctx.beginPath();
    ctx.rect(x * dpr, y * dpr, width * dpr, height * dpr);
    ctx.clip();
    ctx.fillStyle = withAlpha(rc.theme.background, 0.9);
    ctx.beginPath();
    ctx.roundRect(x * dpr, y * dpr, width * dpr, height * dpr, 3 * dpr);
    ctx.fill();
    ctx.strokeStyle = rc.theme.axisText;
    ctx.lineWidth = dpr;
    const cx = (x + 8) * dpr,
      cy = (y + height / 2) * dpr,
      r = 3 * dpr;
    ctx.beginPath();
    if (o.collapsed) {
      ctx.moveTo(cx - r / 2, cy - r);
      ctx.lineTo(cx + r / 2, cy);
      ctx.lineTo(cx - r / 2, cy + r);
    } else {
      ctx.moveTo(cx - r, cy - r / 2);
      ctx.lineTo(cx, cy + r / 2);
      ctx.lineTo(cx + r, cy - r / 2);
    }
    ctx.stroke();
    ctx.fillStyle = rc.theme.axisText;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, (x + 16) * dpr, cy);
    ctx.restore();
  }

  public hitTest(x: number, y: number): PrimitiveHit | null {
    const b = this._bounds;
    return b && x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height
      ? { externalId: INDICATOR_LEGEND_TOGGLE, zOrder: 'top', distance: 0, cursor: 'pointer' }
      : null;
  }
}

/**
 * @internal What a pane's frame draws and the pointer can reach: a folded
 * pane only its legend rows and its buttons, and with `legendsHidden` no
 * legend row, no fold row and no buttons at all
 * (`ChartOptions.legendHiddenWhileMeasuring`).
 */
export function paneLivePrimitives(all: readonly IPrimitive[], collapsed: boolean, legendsHidden: boolean): readonly IPrimitive[] {
  const live = collapsed ? all.filter((p) => p instanceof PaneLegend || p instanceof PaneControls) : all;
  return legendsHidden
    ? live.filter((p) => !(p instanceof PaneLegend) && !(p instanceof IndicatorLegendToggle) && !(p instanceof PaneControls))
    : live;
}
