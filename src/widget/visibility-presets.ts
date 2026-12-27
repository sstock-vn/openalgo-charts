/**
 * The presets of the Visibility submenu, shared by the drawing
 * toolbar's "more" menu and the right-click menu: each writes the selection's
 * visibility per interval unit (`visibilityPreset` from the chart's interval)
 * as one undo step.
 */
import { intervalUnitOf, visibilityPreset, type VisibilityPreset } from '@sstock/charts/draw';
import { editableIds, historyStep, type WidgetContext } from './context';
import type { WidgetBuiltinMessage } from './localization';

/** The presets in the order the menu lists them, with the words it shows. */
export const VISIBILITY_PRESETS: ReadonlyArray<{ readonly preset: VisibilityPreset; readonly label: WidgetBuiltinMessage }> = [
  { preset: 'current-and-above', label: 'Current interval and above' },
  { preset: 'current-and-below', label: 'Current interval and below' },
  { preset: 'current-only', label: 'Current interval only' },
  { preset: 'all', label: 'All intervals' },
];

/** Whether `preset` can be measured from the chart's interval: every one but `'all'` needs a unit. */
export const presetAvailable = (ctx: WidgetContext, preset: VisibilityPreset): boolean =>
  preset === 'all' || intervalUnitOf(ctx.draw.interval()) !== null;

/** Write `preset` to every editable drawing of `ids`, as one undo step. */
export function applyVisibilityPreset(ctx: WidgetContext, preset: VisibilityPreset, ids: readonly string[]): void {
  const intervals = visibilityPreset(preset, ctx.draw.interval());
  const targets = editableIds(ctx.draw, ids);
  if (targets.length === 0) return;
  historyStep(ctx, 'intervals', () => {
    ctx.draw.updateMany(targets.map((id) => ({ id, patch: { intervals } })));
  });
}
