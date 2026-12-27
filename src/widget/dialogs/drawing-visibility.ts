/**
 * The Visibility tab of the drawing properties dialog (a tab of kind
 * `'visibility'`): one row per interval unit, each a switch
 * and the lowest and highest count it shows at. Every edit writes the whole
 * set as visibility per unit (`Drawing.intervals` `{ units }`); a row left on
 * over its whole span writes nothing, so a drawing shown everywhere keeps no
 * field. A version 3 range opens as the rows it amounts to (`rangeToUnits`)
 * and is rewritten as units on the first edit.
 *
 * Between the two counts sits a two-ended slider: two native range inputs
 * laid over one track, since the platform has no two-thumb range. A handle
 * moves its count as it is dragged and writes on release, and cannot pass
 * the other handle.
 */
import {
  INTERVAL_UNIT_BOUNDS,
  INTERVAL_UNITS,
  intervalUnitOf,
  rangeToUnits,
  type Drawing,
  type DrawingIntervalUnits,
  type IntervalUnit,
} from '@sstock/charts/draw';
import { editableIds, type WidgetContext } from '../context';
import { el } from '../form';
import { widgetText, type WidgetBuiltinMessage } from '../localization';
import { drawingPropertiesLayout } from './drawing-properties-layout';

export interface DrawingVisibilityHandle {
  /** Read the drawing again (an undo, another surface's edit). */
  refresh(): void;
  destroy(): void;
}

const UNIT_LABELS: Readonly<Record<IntervalUnit, WidgetBuiltinMessage>> = {
  tick: 'Ticks',
  second: 'Seconds',
  minute: 'Minutes',
  hour: 'Hours',
  day: 'Days',
  week: 'Weeks',
  month: 'Months',
};

/** The rows: the layout's `visibilityUnits`, else the units the host's intervals fall in, else every unit but ticks. */
export function visibilityUnits(ctx: WidgetContext): IntervalUnit[] {
  const asked = drawingPropertiesLayout(ctx).visibilityUnits;
  if (asked !== undefined) return INTERVAL_UNITS.filter((u) => asked.includes(u));
  const served = new Set((ctx.intervals ?? []).flatMap((code) => intervalUnitOf(code)?.unit ?? []));
  return served.size > 0 ? INTERVAL_UNITS.filter((u) => served.has(u)) : INTERVAL_UNITS.filter((u) => u !== 'tick');
}

/** A drawing's visibility as units: its own, its range's, or none. */
const unitsOf = (d: Drawing | undefined): DrawingIntervalUnits['units'] =>
  d?.intervals === undefined ? {} : (d.intervals.units ?? rangeToUnits(d.intervals).units);

let sequence = 0;

/** Mount the rows into `pane` for the drawings `ids()` names; `lockedOut` greys them with its reason. */
export function mountDrawingVisibility(
  ctx: WidgetContext,
  pane: HTMLElement,
  ids: () => readonly string[],
  lockedOut: () => string | null,
): DrawingVisibilityHandle {
  const doc = ctx.document;
  const box = el(doc, 'div', 'oac-props__visibility');
  pane.appendChild(box);
  const rows = visibilityUnits(ctx).map((unit) => {
    const [lo, hi] = INTERVAL_UNIT_BOUNDS[unit];
    const row = el(doc, 'div', 'oac-row oac-vis');
    row.dataset.unit = unit;
    const on = el(doc, 'input');
    on.type = 'checkbox';
    on.id = `oac-vis-${++sequence}-${unit}`;
    const label = el(doc, 'label', 'oac-row__label', widgetText(ctx, UNIT_LABELS[unit]));
    label.setAttribute('for', on.id);
    const count = (cls: string, name: WidgetBuiltinMessage): HTMLInputElement => {
      const input = el(doc, 'input', `oac-input--num ${cls}`);
      input.type = 'number';
      input.min = String(lo);
      input.max = String(hi);
      input.step = '1';
      input.setAttribute('aria-label', `${widgetText(ctx, UNIT_LABELS[unit])} ${widgetText(ctx, name)}`);
      return input;
    };
    const from = count('oac-vis__from', 'From'),
      to = count('oac-vis__to', 'To');
    const range = el(doc, 'div', 'oac-vis__range');
    const thumb = (cls: string, count: HTMLInputElement): HTMLInputElement => {
      const input = el(doc, 'input', cls);
      input.type = 'range';
      input.min = String(lo);
      input.max = String(hi);
      input.step = '1';
      input.setAttribute('aria-label', count.getAttribute('aria-label') ?? '');
      range.appendChild(input);
      return input;
    };
    const low = thumb('oac-vis__lo', from),
      high = thumb('oac-vis__hi', to);
    row.append(on, label, from, range, to);
    box.appendChild(row);
    const r = { unit, lo, hi, on, from, to, range, low, high };
    for (const input of [on, from, to]) input.addEventListener('change', write);
    for (const handle of [low, high]) {
      handle.addEventListener('input', () => drag(r, handle));
      handle.addEventListener('change', () => {
        drag(r, handle);
        write();
      });
    }
    return r;
  });
  type Row = (typeof rows)[number];

  /** A handle dragged: held on its side of the other one, its count following, nothing written until release. */
  function drag(r: Row, moved: HTMLInputElement): void {
    const a = Number(r.low.value),
      b = Number(r.high.value);
    if (moved === r.low && a > b) r.low.value = String(b);
    if (moved === r.high && b < a) r.high.value = String(a);
    r.from.value = r.low.value;
    r.to.value = r.high.value;
    fill(r);
  }

  /** The track's filled stretch between the handles, as the stylesheet reads it. */
  function fill(r: Row): void {
    const at = (v: string): string => `${((Number(v) - r.lo) / Math.max(1, r.hi - r.lo)) * 100}%`;
    r.range.style.setProperty('--oac-vis-lo', at(r.low.value));
    r.range.style.setProperty('--oac-vis-hi', at(r.high.value));
  }

  function read(): void {
    const units = unitsOf(ctx.draw.get(ids()[0] ?? ''));
    const why = lockedOut();
    for (const r of rows) {
      const entry = units[r.unit];
      r.on.checked = entry !== false;
      r.from.value = String(entry === false || entry === undefined ? r.lo : (entry.from ?? r.lo));
      r.to.value = String(entry === false || entry === undefined ? r.hi : (entry.to ?? r.hi));
      r.low.value = r.from.value;
      r.high.value = r.to.value;
      fill(r);
      for (const input of [r.on, r.from, r.to, r.low, r.high]) {
        input.disabled = why !== null;
        input.title = why ?? '';
      }
      r.from.disabled = r.to.disabled = r.low.disabled = r.high.disabled = why !== null || !r.on.checked;
    }
  }

  function write(): void {
    // Units with no row (another host's, or ticks) keep what the drawing had.
    const units: DrawingIntervalUnits['units'] = { ...unitsOf(ctx.draw.get(ids()[0] ?? '')) };
    for (const r of rows) {
      const clamp = (input: HTMLInputElement, fallback: number): number => {
        const n = Math.round(Number(input.value));
        return Number.isFinite(n) && input.value.trim() !== '' ? Math.min(r.hi, Math.max(r.lo, n)) : fallback;
      };
      const a = clamp(r.from, r.lo),
        b = clamp(r.to, r.hi);
      const [from, to] = a <= b ? [a, b] : [b, a];
      if (!r.on.checked) units[r.unit] = false;
      else if (from === r.lo && to === r.hi) delete units[r.unit];
      else units[r.unit] = { from, to };
    }
    const intervals = Object.keys(units).length === 0 ? null : { units };
    const targets = editableIds(ctx.draw, ids());
    if (targets.length > 0) ctx.draw.updateMany(targets.map((id) => ({ id, patch: { intervals } })));
    read();
  }

  read();
  return {
    refresh: read,
    destroy: () => {
      box.remove();
    },
  };
}
