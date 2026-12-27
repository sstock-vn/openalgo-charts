/**
 * The host's layout of the floating drawing toolbar (`WidgetOptions.
 * drawingToolbar` as an object): which controls show and in what order,
 * where the bar sits, the widths its menu offers and the rows of its "more"
 * menu. Kept out of `drawing-toolbar.ts` so the toolbar's own wiring stays
 * one readable function; everything here is a piece it composes.
 */
import type { SettingsField } from '@sstock/charts/draw';
import type { WidgetContext } from './context';
import { colorPickerLook, createColorPicker, type ColorPickerHandle } from './color-picker';
import { button, el } from './form';
import { widgetText, type WidgetBuiltinMessage } from './localization';
import { openMenu, type MenuRow } from './menu';
import type { DrawingAction } from './drawing-actions';
import { applyVisibilityPreset, presetAvailable, VISIBILITY_PRESETS } from './visibility-presets';

/** A control of the toolbar, or `'|'` for a separator. Since 2.7.5. */
export type DrawingToolbarItem =
  | 'handle'
  | 'line-color'
  | 'text-color'
  | 'fill'
  | 'width'
  | 'style'
  | 'font-size'
  | 'settings'
  | 'lock'
  | 'delete'
  | 'more'
  | '|';

/** A row of the toolbar's "more" menu; `order` and `visibility` are submenus. Since 2.7.5. */
export type DrawingToolbarMoreItem = 'properties' | 'clone' | 'copy' | 'hide' | 'order' | 'visibility' | 'templates';

/** The toolbar as a host lays it out. Every field defaults to today's bar. Since 2.7.5. */
export interface DrawingToolbarConfig {
  /** `'follow'` (default) sits by the selection; `'fixed'` at the top centre of the chart. */
  position?: 'follow' | 'fixed';
  /** The controls, in order. Each still shows only where every selected drawing's schema has its field. */
  items?: readonly DrawingToolbarItem[];
  /** The widths the width menu offers, in px. Default `TOOLBAR_LINE_WIDTHS`. */
  lineWidths?: readonly number[];
  /** The rows of the "more" menu, in order. Default: today's rows. */
  moreItems?: readonly DrawingToolbarMoreItem[];
}

/** The text sizes the font-size menu offers, in px. */
export const TOOLBAR_FONT_SIZES: readonly number[] = [10, 11, 12, 14, 16, 20, 24, 28, 32, 40];

/** Today's controls, in today's order. */
export const DEFAULT_TOOLBAR_ITEMS: readonly DrawingToolbarItem[] = ['line-color', 'width', 'style', '|', 'lock', 'delete', '|', 'more'];

/** The colour controls beyond the line colour, each behind its own field. */
const EXTRA_COLORS = [
  { item: 'text-color', path: 'text.color', label: 'Text color' },
  { item: 'fill', path: 'style.fillColor', label: 'Fill color' },
] as const;

export interface ToolbarExtras {
  /** The extra controls by item, as they go into the bar. */
  readonly nodes: Partial<Record<DrawingToolbarItem, HTMLElement>>;
  /** The element that takes focus for each extra control. */
  readonly focus: Partial<Record<DrawingToolbarItem, HTMLElement>>;
  /** Show, fill and enable them for the selection. */
  paint(fields: ReadonlyMap<string, SettingsField>, valueOf: (field: SettingsField) => unknown, why: string | null): void;
  destroy(): void;
}

/** The text colour and fill pickers and the gear, built only when the layout names them. */
export function toolbarExtras(
  ctx: WidgetContext,
  id: string,
  items: readonly DrawingToolbarItem[],
  setField: (path: string, value: unknown) => void,
  openProperties: () => void,
): ToolbarExtras {
  const doc = ctx.document;
  const pickers: Array<{ path: string; label: string; picker: ColorPickerHandle }> = [];
  const nodes: Partial<Record<DrawingToolbarItem, HTMLElement>> = {};
  const focus: Partial<Record<DrawingToolbarItem, HTMLElement>> = {};
  for (const spec of EXTRA_COLORS) {
    if (!items.includes(spec.item)) continue;
    const label = widgetText(ctx, spec.label);
    const picker = createColorPicker(doc, {
      ...colorPickerLook(ctx),
      id: `${id}-${spec.item}`,
      label,
      value: '#000000',
      translate: ctx.translate,
      openOverlay: ctx.openOverlay,
      onChange: (value) => {
        setField(spec.path, value);
      },
    });
    picker.el.classList.add('oac-drawbar__color');
    picker.trigger.dataset.drawbar = spec.item;
    pickers.push({ path: spec.path, label, picker });
    nodes[spec.item] = picker.el;
    focus[spec.item] = picker.trigger;
  }
  let fontSize: HTMLButtonElement | null = null;
  let fontNow: unknown;
  if (items.includes('font-size')) {
    const sizeButton = button(doc, {
      label: '',
      onClick: () => {
        openMenu(
          ctx,
          sizeButton,
          TOOLBAR_FONT_SIZES.map((size) => ({
            label: String(size),
            on: fontNow === size,
            onSelect: () => {
              setField('text.fontSize', size);
            },
          })),
          { ariaLabel: widgetText(ctx, 'Font size') },
        );
      },
    });
    sizeButton.classList.add('oac-drawbar__width');
    sizeButton.setAttribute('aria-haspopup', 'menu');
    sizeButton.dataset.drawbar = 'font-size';
    fontSize = sizeButton;
    nodes['font-size'] = sizeButton;
    focus['font-size'] = sizeButton;
  }
  if (items.includes('handle')) {
    // The grip a fixed bar is dragged by (drawing-toolbar-spot.ts); a pointer affordance, not a tab stop.
    const grip = el(doc, 'span', 'oac-drawbar__handle');
    grip.dataset.drawbar = 'handle';
    grip.setAttribute('aria-hidden', 'true');
    grip.title = widgetText(ctx, 'Move');
    nodes.handle = grip;
  }
  if (items.includes('settings')) {
    const gear = button(doc, { label: widgetText(ctx, 'Settings...'), icon: 'settings', iconOnly: true, onClick: openProperties });
    gear.dataset.drawbar = 'settings';
    nodes.settings = gear;
    focus.settings = gear;
  }
  return {
    nodes,
    focus,
    paint: (fields, valueOf, why) => {
      for (const { path, label, picker } of pickers) {
        const field = fields.get(path);
        picker.el.hidden = field === undefined;
        if (field === undefined) continue;
        const now = valueOf(field);
        picker.el.classList.toggle('is-mixed', now === undefined);
        if (now !== undefined) picker.write(now);
        picker.trigger.disabled = why !== null;
        picker.trigger.title = why === null ? label : `${label} (${why})`;
      }
      if (fontSize !== null) {
        const field = fields.get('text.fontSize');
        fontSize.hidden = field === undefined;
        if (field !== undefined) {
          fontNow = valueOf(field);
          fontSize.textContent = fontNow === undefined ? widgetText(ctx, 'mixed') : String(fontNow);
          fontSize.disabled = why !== null;
          fontSize.setAttribute('aria-label', widgetText(ctx, 'Font size'));
        }
      }
    },
    destroy: () => {
      for (const { picker } of pickers) picker.destroy();
    },
  };
}

/** The bar's children for `items`: the named controls in order, a fresh separator for each `'|'`. */
export function layoutToolbar(
  doc: Document,
  items: readonly DrawingToolbarItem[],
  named: Partial<Record<DrawingToolbarItem, HTMLElement>>,
): HTMLElement[] {
  return items.flatMap((item) => (item === '|' ? [el(doc, 'span', 'oac-sep')] : named[item] === undefined ? [] : [named[item]!]));
}

/**
 * Hide every separator with nothing shown before it since the last one, or
 * nothing after it: a group whose controls all stood down leaves no stray rule.
 */
export function tidySeparators(bar: HTMLElement): void {
  let shownSince = false;
  let pending: HTMLElement | null = null;
  for (const child of Array.from(bar.children) as HTMLElement[]) {
    if (child.classList.contains('oac-sep')) {
      child.hidden = true;
      if (shownSince) {
        pending = child;
        shownSince = false;
      }
      continue;
    }
    if (child.hidden) continue;
    if (pending !== null) {
      pending.hidden = false;
      pending = null;
    }
    shownSince = true;
  }
}

/** What the "more" rows act through: the toolbar's own action runner and dialogs. */
export interface MoreMenuHost {
  run(action: DrawingAction, targets: readonly string[]): void;
  openProperties(targets: readonly string[]): void;
  copy(targets: readonly string[]): void;
  hidden: boolean;
  readOnly: string | null;
  duplicateKey: string | undefined;
  templates(): Array<MenuRow | string>;
}

/**
 * The "more" menu as `items` lists it, the order rows grouped into one
 * submenu; with no list, today's menu, its order rows under a heading.
 */
export function moreMenuRows(
  ctx: WidgetContext,
  items: readonly DrawingToolbarMoreItem[] | undefined,
  targets: readonly string[],
  host: MoreMenuHost,
): Array<MenuRow | string> {
  const t = (text: WidgetBuiltinMessage): string => widgetText(ctx, text);
  const rows: Array<MenuRow | string> = [];
  for (const item of items ?? (['properties', 'clone', 'hide', 'order-section', 'templates'] as const)) {
    switch (item) {
      case 'properties':
        rows.push({
          label: t('Properties...'),
          icon: 'settings',
          onSelect: () => {
            host.openProperties(targets);
          },
        });
        break;
      case 'clone':
        rows.push({
          label: t('Duplicate'),
          icon: 'duplicate',
          key: host.duplicateKey,
          onSelect: () => {
            host.run('duplicate', targets);
          },
        });
        break;
      case 'copy':
        rows.push({
          label: t('Copy drawing'),
          icon: 'copy',
          onSelect: () => {
            host.copy(targets);
          },
        });
        break;
      case 'hide':
        rows.push({
          label: host.hidden ? t('Show') : t('Hide'),
          icon: host.hidden ? 'eye-off' : 'eye',
          disabled: host.readOnly !== null,
          sub: host.readOnly ?? undefined,
          onSelect: () => {
            host.run('visible', targets);
          },
        });
        break;
      case 'order':
        rows.push({ label: t('Order'), onSelect: () => {}, children: orderRows(t, targets, host) });
        break;
      case 'visibility':
        rows.push({
          label: t('Visibility'),
          onSelect: () => {},
          disabled: host.readOnly !== null,
          children: VISIBILITY_PRESETS.map(({ preset, label }) => ({
            label: t(label),
            disabled: !presetAvailable(ctx, preset),
            onSelect: () => {
              applyVisibilityPreset(ctx, preset, targets);
            },
          })),
        });
        break;
      case 'order-section':
        rows.push(t('Order'), ...orderRows(t, targets, host));
        break;
      case 'templates':
        rows.push(...host.templates());
        break;
    }
  }
  return rows;
}

/** The four rows that move drawings in the paint order. */
function orderRows(t: (text: WidgetBuiltinMessage) => string, targets: readonly string[], host: MoreMenuHost): MenuRow[] {
  return [
    {
      label: t('Bring to front'),
      icon: 'front',
      onSelect: () => {
        host.run('front', targets);
      },
    },
    {
      label: t('Send to back'),
      icon: 'back',
      onSelect: () => {
        host.run('back', targets);
      },
    },
    {
      label: t('In front of the series'),
      icon: 'above-series',
      onSelect: () => {
        host.run('above', targets);
      },
    },
    {
      label: t('Behind the series'),
      icon: 'behind-series',
      onSelect: () => {
        host.run('behind', targets);
      },
    },
  ];
}

/** Where a `'fixed'` bar sits in a frame: centred along the top. */
export function fixedSpot(frame: { left: number; right: number; top: number }, width: number, pad: number): { x: number; y: number } {
  return { x: frame.left + (frame.right - frame.left - width) / 2, y: frame.top + pad };
}
