/**
 * The host's layout of the drawing properties dialog (`WidgetOptions.
 * drawingProperties`): where it opens, whether its action row shows, which
 * tab it opens on, and whether its edits apply as they are made (Done) or
 * wait for Ok, with Cancel taking every one of them back.
 *
 * The layout is kept beside the widget context, as the colour picker's look
 * is, so a custom context needs nothing new and the dialog reads it at mount.
 */
import type { Drawing, DrawingPatch, IntervalUnit } from '@sstock/charts/draw';
import type { WidgetContext } from '../context';
import { button } from '../form';
import { widgetText } from '../localization';

/** How the drawing properties dialog is laid out. Every field defaults to today's dialog. Since 2.7.5. */
export interface DrawingPropertiesLayout {
  /** `'anchored'` (default) opens by the selection; `'center'` in the middle of the chart. */
  placement?: 'anchored' | 'center';
  /** The row of lock, hide, order, duplicate and delete buttons over the tabs. Default true. */
  actionsRow?: boolean;
  /**
   * `'done'` (default): every edit applies as it is made, each its own step.
   * `'ok-cancel'`: the edits preview live and are one undo step on Ok;
   * Cancel, Escape, the close button and a click outside take them all back
   * and leave no step.
   */
  footer?: 'done' | 'ok-cancel';
  /** Open on the tab last shown, for the life of the widget. Default false (the Style tab). */
  rememberTab?: boolean;
  /** The Coordinates tab lists each anchor's `'time'` (default: date and time) or `'bar'`: its index from the first loaded bar. */
  coordinates?: 'time' | 'bar';
  /** The tabs, in order. Default: Style (every field) and Coordinates. */
  tabs?: readonly DrawingPropertiesTab[];
  /** A pencil by the title renames the drawing (`props.name`), which the title then shows. Default false. */
  rename?: boolean;
  /** The rows of a `'visibility'` tab, shortest first. Default: the units the host's intervals fall in. */
  visibilityUnits?: readonly IntervalUnit[];
}

/** One tab of the dialog. Since 2.7.5. */
export interface DrawingPropertiesTab {
  /** Its id: what `rememberTab` keeps and `DrawingPropertiesOptions.tab` names. */
  id: string;
  /** Its words, shown as given. */
  label: string;
  /** `'fields'`: settings rows; `'coordinates'`: every anchor's time and price; `'visibility'`: the interval units it shows on. */
  kind: 'fields' | 'coordinates' | 'visibility';
  /**
   * `'fields'` only: the schema groups it shows (`SettingsField.group`:
   * `line`, `fill`, `text`, `levels`, `behavior`...). Absent: every field no
   * other tab names. A tab with groups and no field for the selection is left out.
   */
  groups?: readonly string[];
  /** A chrome icon id before the label. */
  icon?: string;
}

/** Both by chart, which a context derived for one surface shares with the shell's. */
const layouts = new WeakMap<object, DrawingPropertiesLayout>();
const lastTab = new WeakMap<object, string>();

/** Set the dialog layout for the widget at `ctx` (`WidgetOptions.drawingProperties`). */
export function setDrawingPropertiesLayout(ctx: { readonly chart: object }, layout: DrawingPropertiesLayout | undefined): void {
  if (layout === undefined) layouts.delete(ctx.chart);
  else layouts.set(ctx.chart, layout);
}

/** The dialog layout for `ctx`: empty when the widget set none. */
export function drawingPropertiesLayout(ctx: { readonly chart: object }): DrawingPropertiesLayout {
  return layouts.get(ctx.chart) ?? {};
}

/** The tab the dialog opens on: the one asked for, else the last shown under `rememberTab`, else Style. */
export function openingTab(ctx: { readonly chart: object }, asked: string | undefined): string {
  return asked ?? (drawingPropertiesLayout(ctx).rememberTab === true ? lastTab.get(ctx.chart) : undefined) ?? 'style';
}

/** Note the tab shown, for the next dialog under `rememberTab`. */
export function rememberTab(ctx: { readonly chart: object }, tab: string): void {
  lastTab.set(ctx.chart, tab);
}

/** Where a centred dialog's top left goes inside `root`. */
export function centredPoint(root: HTMLElement, panel: HTMLElement): { point: { x: number; y: number } } {
  const r = root.getBoundingClientRect();
  return { point: { x: (r.width - (panel.offsetWidth || 200)) / 2, y: (r.height - (panel.offsetHeight || 100)) / 2 } };
}

/** What the edit session of an Ok/Cancel dialog does when it ends. */
export interface PropertiesSession {
  /** End it: keep the edits as one step (`keep`) or put every drawing back as it was. */
  finish(keep: boolean): void;
}

/** The fields of a drawing Cancel puts back. */
type Restorable = Pick<Drawing, 'style' | 'points'> &
  Partial<Pick<Drawing, 'text' | 'props' | 'viewportPoints' | 'space' | 'locked' | 'visible' | 'intervals'>>;

/** A key set to undefined for every key `now` has and `then` does not, so a merge removes it. */
function withRemovals<T extends object>(then: T | undefined, now: T | undefined): T {
  const out: Record<string, unknown> = { ...then };
  for (const key of Object.keys(now ?? {})) if (!(key in out)) out[key] = undefined;
  return out as T;
}

/**
 * Open the edit session of an Ok/Cancel dialog over `ids`: one history group
 * from here (`ChartHistory.group`, whose changes that cancel out leave no
 * step), and a copy of each drawing to put back. Without a chart history the
 * controller records each edit, and Cancel's restore is one more step.
 */
export function openPropertiesSession(ctx: Pick<WidgetContext, 'draw' | 'history'>, ids: readonly string[]): PropertiesSession {
  const end = ctx.history?.group('Drawing properties') ?? ((): void => {});
  const saved = new Map<string, Restorable>();
  for (const id of ids) {
    const d = ctx.draw.get(id);
    if (d !== undefined) saved.set(id, JSON.parse(JSON.stringify(d)) as Restorable);
  }
  let done = false;
  return {
    finish: (keep) => {
      if (done) return;
      done = true;
      if (!keep) {
        const patches: Array<{ id: string; patch: DrawingPatch }> = [];
        for (const [id, then] of saved) {
          const now = ctx.draw.get(id);
          if (now === undefined) continue;
          patches.push({
            id,
            patch: {
              style: withRemovals(then.style, now.style),
              text: withRemovals(then.text, now.text),
              props: withRemovals(then.props, now.props),
              points: then.points,
              locked: then.locked === true,
              visible: then.visible !== false,
              intervals: then.intervals ?? null,
              space: then.space === 'viewport' ? 'viewport' : 'data',
              ...(then.viewportPoints === undefined ? {} : { viewportPoints: then.viewportPoints }),
            },
          });
        }
        if (patches.length > 0) ctx.draw.updateMany(patches);
      }
      end();
    },
  };
}

/**
 * The dialog's footer as the layout asks: Done, or Cancel and OK over an edit
 * session. Under Ok/Cancel every way out but OK is a Cancel: the close
 * button, Escape, a click outside. `finish` runs once the dialog has closed.
 */
export function propertiesFooter(ctx: WidgetContext, actions: HTMLElement, ids: readonly string[], close: () => void): { finish(): void } {
  const doc = ctx.document;
  if (drawingPropertiesLayout(ctx).footer !== 'ok-cancel') {
    actions.appendChild(button(doc, { label: widgetText(ctx, 'Done'), variant: 'primary', onClick: close }));
    return { finish: () => {} };
  }
  const edits = openPropertiesSession(ctx, ids);
  let keep = false;
  actions.append(
    button(doc, { label: widgetText(ctx, 'Cancel'), onClick: close }),
    button(doc, {
      label: widgetText(ctx, 'OK'),
      variant: 'primary',
      onClick: () => {
        keep = true;
        close();
      },
    }),
  );
  return {
    finish: () => {
      edits.finish(keep);
    },
  };
}
