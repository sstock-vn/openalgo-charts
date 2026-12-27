/**
 * The tabs of the drawing properties dialog: by default Style (every field)
 * and Coordinates (the anchors); a host lays out its own through
 * `DrawingPropertiesLayout.tabs` (Style, Text and Coordinates, say), each
 * fields tab taking the schema groups it names.
 */
import type { SettingsField } from '@sstock/charts/draw';
import type { WidgetContext } from '../context';
import { el, tabList, type FormHandle } from '../form';
import { widgetText } from '../localization';
import type { DrawingCoordinatesHandle } from './drawing-coordinates';
import type { DrawingVisibilityHandle } from './drawing-visibility';
import { drawingPropertiesLayout, openingTab, rememberTab, type DrawingPropertiesTab } from './drawing-properties-layout';

/** The fields `tab` shows out of `fields`, given every tab of the dialog. */
export function fieldsOfTab(fields: readonly SettingsField[], tab: DrawingPropertiesTab, tabs: readonly DrawingPropertiesTab[]): SettingsField[] {
  if (tab.kind !== 'fields') return [];
  if (tab.groups !== undefined) return fields.filter((f) => f.group !== undefined && tab.groups!.includes(f.group));
  const claimed = new Set(tabs.flatMap((t) => (t.kind === 'fields' ? (t.groups ?? []) : [])));
  return fields.filter((f) => f.group === undefined || !claimed.has(f.group));
}

export interface PropertiesTabs {
  /** Rebuild every fields tab for the current schema (a new selection, a read-only change). */
  render(): void;
  /** Re-read every form's values. */
  sync(values: Record<string, unknown>): void;
  /** Re-read the anchors, when their tab was opened. */
  refresh(): void;
  destroy(): void;
}

/**
 * Mount the tab row and the panes into `body`: one pane per fields tab, built
 * through `renderFields`, and the anchors' pane, built on first view (most
 * edits never open it).
 */
export function mountPropertiesTabs(
  ctx: WidgetContext,
  body: HTMLElement,
  spec: {
    opening: string | undefined;
    fields(): readonly SettingsField[];
    renderFields(pane: HTMLElement, fields: SettingsField[]): FormHandle | null;
    coordinates(pane: HTMLElement): DrawingCoordinatesHandle;
    visibility(pane: HTMLElement): DrawingVisibilityHandle;
  },
): PropertiesTabs {
  const doc = ctx.document;
  const all: readonly DrawingPropertiesTab[] = drawingPropertiesLayout(ctx).tabs ?? [
    { id: 'style', label: widgetText(ctx, 'Style'), kind: 'fields', icon: 'brush' },
    { id: 'coordinates', label: widgetText(ctx, 'Coordinates'), kind: 'coordinates', icon: 'coordinates' },
  ];
  const panes = new Map<string, HTMLElement>();
  const forms: FormHandle[] = [];
  const anchors = el(doc, 'div', 'oac-props__pane oac-props__anchors');
  const shownOn = el(doc, 'div', 'oac-props__pane oac-props__shown-on');
  body.append(anchors, shownOn);
  let nav: HTMLElement | null = null;
  let coords: DrawingCoordinatesHandle | null = null;
  let units: DrawingVisibilityHandle | null = null;
  let tab = openingTab(ctx, spec.opening);
  const shown = (): DrawingPropertiesTab[] =>
    all.filter((t) => t.kind !== 'fields' || t.groups === undefined || fieldsOfTab(spec.fields(), t, all).length > 0);

  function show(): void {
    for (const [id, pane] of panes) pane.hidden = id !== tab;
    const kind = all.find((t) => t.id === tab)?.kind;
    anchors.hidden = kind !== 'coordinates';
    shownOn.hidden = kind !== 'visibility';
    // Built on first view: most edits never open them.
    if (!anchors.hidden && coords === null) coords = spec.coordinates(anchors);
    if (!shownOn.hidden && units === null) units = spec.visibility(shownOn);
  }

  function render(): void {
    for (const form of forms.splice(0)) form.destroy();
    for (const pane of panes.values()) pane.remove();
    panes.clear();
    const list = shown();
    if (!list.some((t) => t.id === tab)) tab = list[0]?.id ?? tab;
    nav?.remove();
    nav = tabList(
      doc,
      list.map((t) => ({ id: t.id, label: t.label, ...(t.icon === undefined ? {} : { icon: t.icon }) })),
      tab,
      'row',
      (next) => {
        tab = next;
        rememberTab(ctx, next);
        show();
      },
    ).el;
    body.insertBefore(nav, body.firstChild);
    for (const t of list) {
      if (t.kind !== 'fields') continue;
      const pane = el(doc, 'div', 'oac-props__pane');
      pane.dataset.tab = t.id;
      body.insertBefore(pane, anchors);
      panes.set(t.id, pane);
      const form = spec.renderFields(pane, fieldsOfTab(spec.fields(), t, all));
      if (form !== null) forms.push(form);
    }
    show();
  }

  render();
  return {
    render,
    sync: (values) => {
      for (const form of forms) form.sync(values);
    },
    refresh: () => {
      coords?.refresh();
      units?.refresh();
    },
    destroy: () => {
      for (const form of forms.splice(0)) form.destroy();
      coords?.destroy();
      units?.destroy();
    },
  };
}
