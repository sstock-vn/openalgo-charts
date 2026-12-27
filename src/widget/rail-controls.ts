/**
 * The rail's controls that act on every drawing at once, each a button whose
 * face does the common thing and whose chevron (or right-click) lists the
 * rest: a magnet switched on and off at the strength last chosen, a lock and
 * an eye over all drawings rather than the selection, and a trash that clears
 * the chart. A host asks for them by name in `RailOptions.controls`
 * (`'magnet-toggle'`, `'lock-all'`, `'hide-all'`, `'remove-all'`); the
 * built-in controls keep their own behaviour.
 */
import type { MagnetMode } from '@sstock/charts/draw';
import { chromeIconSvg } from '@sstock/charts/draw';
import { h, type TipSpec, type WidgetContext } from './context';
import { readSpot, type ToolbarSpot } from './drawing-toolbar-spot';
import { chromeGlyph } from './form';
import { widgetText } from './localization';
import type { MenuRow } from './menu';
import { addWidgetStyles } from './styles';
import { createZoomBox, ZOOM_BOX_CSS } from './zoom-box';

/** A rail button's tip, with the tool it stands for so `RailOptions.tips.hint` can word it. */
export type RailTip = TipSpec & { tool?: string | undefined };

export interface RailBtnSpec {
  cls?: string;
  glyphEl: HTMLElement;
  tip: () => RailTip | null;
  onClick: (e: MouseEvent) => void;
  onContext?: (e: MouseEvent) => void;
}

/** What the eye hides: the drawings, the studies, or both. */
export type RailHideMode = 'drawings' | 'indicators' | 'all';

/** The preferences these controls keep beside the rail's own. */
export interface RailModePrefs {
  /** The strength the magnet comes back at when switched on. */
  magnetStrength?: 'weak' | 'strong';
  hideMode?: RailHideMode;
  /** The eye is shut; with studies in the mode, the ones it hid. */
  hiding?: boolean;
  hiddenStudies?: string[];
  locking?: boolean;
  /** The trash takes locked drawings too. */
  removeLocked?: boolean;
  /** The magnet snaps to overlay studies too; unset leaves the host's `magnetIndicators`. */
  magnetIndicators?: boolean;
  /** The favourites bar (`RailOptions.favoritesBar`) was hidden by its control. */
  favoritesBarHidden?: boolean;
  /** Where the favourites bar was dragged to, from the chart's top left, in px. */
  favoritesBarSpot?: ToolbarSpot;
  /** How the pointer reads on the chart (`RailOptions.cursors`). */
  cursorMode?: RailCursorMode;
}

export type RailCursorMode = 'cross' | 'dot' | 'arrow' | 'demo';
export const RAIL_CURSOR_MODES: readonly RailCursorMode[] = ['cross', 'dot', 'arrow', 'demo'];

/** Read the stored fields, dropping what is not of the right kind. */
export function sanitizeModePrefs(r: Record<string, unknown>, out: RailModePrefs): void {
  if (r.magnetStrength === 'weak' || r.magnetStrength === 'strong') out.magnetStrength = r.magnetStrength;
  if (r.hideMode === 'drawings' || r.hideMode === 'indicators' || r.hideMode === 'all') out.hideMode = r.hideMode;
  if (r.hiding === true) out.hiding = true;
  if (Array.isArray(r.hiddenStudies)) out.hiddenStudies = r.hiddenStudies.filter((id): id is string => typeof id === 'string');
  if (r.locking === true) out.locking = true;
  if (r.removeLocked === true) out.removeLocked = true;
  if (typeof r.magnetIndicators === 'boolean') out.magnetIndicators = r.magnetIndicators;
  if (r.favoritesBarHidden === true) out.favoritesBarHidden = true;
  const spot = readSpot(r.favoritesBarSpot);
  if (spot !== null) out.favoritesBarSpot = spot;
  const cursor = RAIL_CURSOR_MODES.find((m) => m === r.cursorMode);
  if (cursor !== undefined) out.cursorMode = cursor;
}

/** The stored fields of `p`, for the handle's copy of the preferences. */
export function modePrefsOf(p: RailModePrefs): RailModePrefs {
  const out: RailModePrefs = {};
  sanitizeModePrefs(p as Record<string, unknown>, out);
  return out;
}

export interface RailModeDeps {
  ctx: WidgetContext;
  makeBtn(spec: RailBtnSpec): HTMLButtonElement;
  openMenu(anchor: HTMLElement, rows: ReadonlyArray<MenuRow | string>): void;
  prefs(): RailModePrefs;
  save(): void;
  magnet(): MagnetMode;
  setMagnet(mode: MagnetMode): void;
  /** Where the controls leave what has to be undone when the rail goes. */
  cleanups: Array<() => void>;
  /** The chart element a zoom box is dragged on; without it there is no zoom. */
  target?: HTMLElement | undefined;
  /** `RailOptions.zoomPrice`: the zoom box fits prices as well as time. */
  zoomPrice?: boolean | undefined;
}

export interface RailModeControls {
  /** The control by name, or undefined for a name these do not cover. */
  button(name: string): HTMLButtonElement | undefined;
  /** Put the stored lock and eye back on the chart: on mount and after a restore. */
  apply(): void;
  /** Follow the chart: pressed states, glyphs, what the trash would take. */
  refresh(): void;
}

type Say = (key: string, fallback: string, values?: Record<string, string | number>) => string;

/** Show a button pressed or not. */
export function setPressed(b: HTMLElement, on: boolean): void {
  b.classList.toggle('is-on', on);
  b.setAttribute('aria-pressed', String(on));
}

/** Put a chrome glyph on a button's face, when it is not the one it shows. A chevron's own comes after the face's. */
export function setFace(b: HTMLElement, glyph: string): void {
  if (b.dataset.glyph === glyph) return;
  b.dataset.glyph = glyph;
  b.querySelector('.oac-glyph')?.replaceWith(chromeGlyph(b.ownerDocument, glyph));
}

/** The chevron that says a button holds a list. */
export function railChevron(doc: Document): HTMLElement {
  const chev = h(doc, 'span', 'oac-rail__chev', { 'aria-hidden': 'true' });
  chev.innerHTML = chromeIconSvg('chevron-right');
  return chev;
}

/** A button whose face does `act`, and whose chevron (or a right-click) lists `rows`. */
export function splitButton(
  d: Pick<RailModeDeps, 'makeBtn' | 'openMenu'>,
  spec: Pick<RailBtnSpec, 'cls' | 'glyphEl' | 'tip'>,
  act: () => void,
  rows: () => ReadonlyArray<MenuRow | string>,
): HTMLButtonElement {
  const open = (): void => {
    d.openMenu(b, rows());
  };
  const b = d.makeBtn({
    ...spec,
    // A click from the keyboard (detail 0) is the face's.
    onClick: (e) => {
      if (e.detail !== 0 && (e.target as Element | null)?.closest?.('.oac-rail__chev') != null) open();
      else act();
    },
    onContext: open,
  });
  b.appendChild(railChevron(b.ownerDocument));
  b.setAttribute('aria-haspopup', 'menu');
  return b;
}

/** Zoom in (arm a box) and zoom out (back one view), which shows only when there is a view to go back to. */
function zoomControls(
  d: RailModeDeps,
  target: HTMLElement,
  t: Say,
  refresh: () => void,
): { button(name: string): HTMLButtonElement; refresh(): void } {
  const doc = d.ctx.document;
  addWidgetStyles(doc, ZOOM_BOX_CSS);
  const zoom = createZoomBox(d.ctx, target, refresh, d.zoomPrice === true);
  d.cleanups.push(() => zoom.destroy());
  const inBtn = d.makeBtn({
    cls: 'oac-rail__btn--chrome',
    glyphEl: chromeGlyph(doc, 'zoom-in'),
    tip: () => ({ title: t('zoomIn', 'Zoom in'), sub: t('zoomInHow', 'Drag across the chart'), side: 'right' }),
    onClick: () => zoom.setArmed(!zoom.armed()),
  });
  const outBtn = d.makeBtn({
    cls: 'oac-rail__btn--chrome',
    glyphEl: chromeGlyph(doc, 'zoom-out'),
    tip: () => ({ title: t('zoomOut', 'Zoom out'), side: 'right' }),
    onClick: () => zoom.zoomOut(),
  });
  return {
    button: (name) => (name === 'zoom' ? inBtn : outBtn),
    refresh: () => {
      setPressed(inBtn, zoom.armed());
      outBtn.hidden = !zoom.canZoomOut();
    },
  };
}

interface TrashKit {
  t: Say;
  drawings: number;
  studies: number;
  removeDrawings(): void;
  removeStudies(): void;
  prefs: RailModePrefs;
  save(): void;
  refresh(): void;
}

/** The trash's list: what each row takes, counted, and after a rule the switch that lets it take locked drawings. */
function trashRows(k: TrashKit): Array<MenuRow | string> {
  const { t, drawings: n, studies: m } = k;
  return [
    {
      label: t('removeDrawings', 'Remove {count} drawings', { count: n }),
      disabled: n === 0,
      onSelect: () => {
        k.removeDrawings();
        k.refresh();
      },
    },
    {
      label: t('removeStudies', 'Remove {count} indicators', { count: m }),
      disabled: m === 0,
      onSelect: () => {
        k.removeStudies();
        k.refresh();
      },
    },
    {
      label: t('removeBoth', 'Remove {drawings} drawings and {indicators} indicators', { drawings: n, indicators: m }),
      disabled: n + m === 0,
      onSelect: () => {
        k.removeDrawings();
        k.removeStudies();
        k.refresh();
      },
    },
    '',
    {
      label: t('removeLocked', 'Always remove locked drawings'),
      mark: 'switch',
      on: k.prefs.removeLocked === true,
      onSelect: () => {
        if (k.prefs.removeLocked === true) delete k.prefs.removeLocked;
        else k.prefs.removeLocked = true;
        k.save();
        k.refresh();
      },
    },
  ];
}

/** The magnet's list: its two strengths, and after a rule the switch that snaps to the studies too. */
function magnetRows(d: RailModeDeps, t: Say): Array<MenuRow | string> {
  const draw = d.ctx.draw;
  const strength = d.prefs().magnetStrength ?? 'weak';
  const pick = (s: 'weak' | 'strong'): void => {
    d.prefs().magnetStrength = s;
    d.save();
    d.setMagnet(s);
  };
  const snapStudies = (): void => {
    const on = !draw.magnetIndicators();
    draw.setOptions({ magnetIndicators: on });
    d.prefs().magnetIndicators = on;
    d.save();
  };
  return [
    { label: t('magnetWeak', 'Weak magnet'), icon: 'magnet', on: strength === 'weak', onSelect: () => pick('weak') },
    { label: t('magnetStrong', 'Strong magnet'), icon: 'magnet', on: strength === 'strong', onSelect: () => pick('strong') },
    '',
    { label: t('magnetIndicators', 'Snap to indicators'), mark: 'switch', on: draw.magnetIndicators(), onSelect: snapStudies },
  ];
}

export function railModeControls(d: RailModeDeps): RailModeControls {
  const { ctx } = d;
  const doc = ctx.document;
  const draw = ctx.draw;
  const t = (key: string, fallback: string, values: Record<string, string | number> = {}): string =>
    widgetText(ctx, `schema.rail.control.${key}`, values, fallback);
  const built = new Map<string, HTMLButtonElement>();
  let zooms: ReturnType<typeof zoomControls> | null | undefined;
  const zoomKit = (): ReturnType<typeof zoomControls> | null =>
    (zooms ??= d.target === undefined ? null : zoomControls(d, d.target, t, () => refresh()));

  /** A face that does `act`, and a chevron (or a right-click) that lists `rows`. */
  const split = (cls: string, glyph: string, tip: () => TipSpec, act: () => void, rows: () => ReadonlyArray<MenuRow | string>): HTMLButtonElement =>
    splitButton(
      d,
      { cls: `oac-rail__btn--chrome ${cls}`, glyphEl: chromeGlyph(doc, glyph), tip },
      () => {
        act();
        refresh();
      },
      rows,
    );

  // ── the magnet: on at the last strength, off ───────────────────────────
  const strength = (): 'weak' | 'strong' => d.prefs().magnetStrength ?? 'weak';

  // ── the eye: drawings, studies or both ─────────────────────────────────
  const mode = (): RailHideMode => d.prefs().hideMode ?? 'drawings';
  const studies = () => ctx.chart.indicators?.() ?? [];
  const hide = (on: boolean): void => {
    const p = d.prefs();
    draw.setOptions({ hidden: on && mode() !== 'indicators' });
    if (on && mode() !== 'drawings') {
      // Only the studies this hid come back: one the user had hidden stays hidden.
      const shut = studies().filter((s) => s.visible());
      for (const s of shut) s.setVisible(false);
      p.hiddenStudies = [...new Set([...(p.hiddenStudies ?? []), ...shut.map((s) => s.id)])];
    } else if (!on) {
      const ids = new Set(p.hiddenStudies ?? []);
      for (const s of studies()) if (ids.has(s.id)) s.setVisible(true);
      delete p.hiddenStudies;
    }
    if (on) p.hiding = true;
    else delete p.hiding;
    d.save();
  };
  const pickMode = (m: RailHideMode): void => {
    if (d.prefs().hiding === true) hide(false);
    d.prefs().hideMode = m;
    hide(true);
  };
  const hideTitle = (): string =>
    mode() === 'drawings'
      ? t('hideDrawingsAll', 'Hide all drawings')
      : mode() === 'indicators'
        ? t('hideStudiesAll', 'Hide all indicators')
        : t('hideEverything', 'Hide all drawings and indicators');

  // ── the lock ──────────────────────────────────────────────────────────
  const lock = (on: boolean): void => {
    draw.setOptions({ locked: on });
    if (on) d.prefs().locking = true;
    else delete d.prefs().locking;
    d.save();
  };

  // ── the trash: drawings, studies or both ───────────────────────────────
  const removable = (): string[] => {
    const locked = d.prefs().removeLocked === true;
    return draw
      .drawings()
      .filter((x) => (locked || x.locked !== true) && x.policy?.editable !== false)
      .map((x) => x.id);
  };
  const removeDrawings = (): void => {
    const ids = removable();
    if (ids.length > 0) draw.removeMany(ids);
  };
  const removeStudies = (): void => {
    for (const s of [...studies()]) ctx.chart.removeIndicator(s.id);
  };

  const make = (name: string): HTMLButtonElement | undefined => {
    if (name === 'zoom' || name === 'zoom-out') return zoomKit()?.button(name);
    if (name === 'magnet-toggle') {
      return split(
        'oac-rail__btn--magnet',
        'magnet',
        () => ({ title: t('magnet', 'Magnet snaps anchors near a bar to its nearest OHLC value'), side: 'right' }),
        () => d.setMagnet(d.magnet() === 'off' ? strength() : 'off'),
        () => magnetRows(d, t),
      );
    }
    if (name === 'lock-all') {
      return d.makeBtn({
        cls: 'oac-rail__btn--chrome',
        glyphEl: chromeGlyph(doc, 'unlock'),
        tip: () => ({ title: t('lockAll', 'Lock all drawings'), side: 'right' }),
        onClick: () => {
          lock(d.prefs().locking !== true);
          refresh();
        },
      });
    }
    if (name === 'hide-all') {
      return split(
        '',
        'eye',
        () => ({ title: hideTitle(), chord: ctx.keymap.format('Mod+Alt+H'), side: 'right' }),
        () => hide(d.prefs().hiding !== true),
        () => [
          {
            label: t('hideDrawings', 'Hide drawings'),
            on: mode() === 'drawings',
            onSelect: () => {
              pickMode('drawings');
              refresh();
            },
          },
          {
            label: t('hideStudies', 'Hide indicators'),
            on: mode() === 'indicators',
            onSelect: () => {
              pickMode('indicators');
              refresh();
            },
          },
          {
            label: t('hideAll', 'Hide all'),
            on: mode() === 'all',
            onSelect: () => {
              pickMode('all');
              refresh();
            },
          },
        ],
      );
    }
    if (name === 'remove-all') {
      const drawingsLabel = (): string => t('removeDrawings', 'Remove {count} drawings', { count: removable().length });
      return split(
        'oac-rail__btn--danger',
        'trash',
        () => ({ title: drawingsLabel(), side: 'right' }),
        removeDrawings,
        () =>
          trashRows({
            t,
            drawings: removable().length,
            studies: studies().length,
            removeDrawings,
            removeStudies,
            prefs: d.prefs(),
            save: d.save,
            refresh,
          }),
      );
    }
    return undefined;
  };

  const refresh = (): void => {
    const set = (name: string, on: boolean, glyph?: string): void => {
      const b = built.get(name);
      if (b === undefined) return;
      setPressed(b, on);
      if (glyph !== undefined) setFace(b, glyph);
      ctx.tips.refreshLabel(b);
    };
    zooms?.refresh();
    set('magnet-toggle', d.magnet() !== 'off');
    built.get('magnet-toggle')?.setAttribute('data-mode', d.magnet());
    set('lock-all', d.prefs().locking === true, d.prefs().locking === true ? 'lock' : 'unlock');
    set('hide-all', d.prefs().hiding === true, d.prefs().hiding === true ? 'eye-off' : 'eye');
    // The trash keeps its list open with nothing to take, as its counts say so.
    const trash = built.get('remove-all');
    if (trash !== undefined) ctx.tips.refreshLabel(trash);
  };

  return {
    button: (name) => {
      const b = built.get(name) ?? make(name);
      if (b === undefined) return undefined;
      if (!built.has(name) && name === 'hide-all') {
        d.cleanups.push(
          ctx.keymap.register(
            'Mod+Alt+H',
            () => {
              hide(d.prefs().hiding !== true);
              refresh();
              return true;
            },
            'global',
            { label: hideTitle(), group: 'Drawing tools' },
          ),
        );
      }
      built.set(name, b);
      return b;
    },
    apply: () => {
      const { locking, hiding, magnetIndicators: snap } = d.prefs();
      draw.setOptions({
        locked: locking === true,
        hidden: hiding === true && mode() !== 'indicators',
        ...(snap === undefined ? {} : { magnetIndicators: snap }),
      });
    },
    refresh,
  };
}
