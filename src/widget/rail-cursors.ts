/**
 * The rail's cursor as a group (`RailOptions.cursors`): its face goes back to
 * the pointer, and its list picks how the pointer reads on the chart, or the
 * eraser. A cross draws the crosshair under a cross; a dot does the same
 * under a dot; an arrow is a plain pointer with no crosshair lines; the
 * presenter's mode rings the pointer while it is pressed, so a watcher can
 * follow a drag. The eraser is the drawing controller's own.
 */
import { chromeCursor } from 'openalgo-charts/draw';
import { h, type WidgetContext } from './context';
import { chromeGlyph } from './form';
import { widgetText } from './localization';
import type { MenuRow } from './menu';
import type { RailBtnSpec } from './rail-controls';
import { addWidgetStyles } from './styles';

export type RailCursorMode = 'cross' | 'dot' | 'arrow' | 'demo';
export const RAIL_CURSOR_MODES: readonly RailCursorMode[] = ['cross', 'dot', 'arrow', 'demo'];

const GLYPH: Readonly<Record<RailCursorMode, string>> = { cross: 'crosshair', dot: 'cursor-dot', arrow: 'cursor', demo: 'cursor-demo' };

// Dark ink on a white halo, as the chart's pointer reads, on a light chart and a dark one alike.
const INK = { color: '#131722', halo: '#fff' } as const;
const POINTER: Readonly<Record<RailCursorMode, () => string>> = {
  cross: () => 'crosshair', dot: () => chromeCursor('cursor-dot', { ...INK, size: 16 }), arrow: () => 'default', demo: () => 'crosshair',
};
const eraserCursor = (): string => chromeCursor('eraser', { ...INK, size: 20, hotspot: [4, 16], fallback: 'default' });

export const RAIL_CURSORS_CSS = `
.oac-widget .oac-presenter { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%;
  background: rgba(242, 54, 69, .25); pointer-events: none; z-index: 5; }
`;

export interface RailCursorDeps {
  ctx: WidgetContext;
  makeBtn(spec: RailBtnSpec): HTMLButtonElement;
  openMenu(anchor: HTMLElement, rows: MenuRow[]): void;
  /** The stored mode, and where a new one is kept. */
  mode(): RailCursorMode;
  setMode(mode: RailCursorMode): void;
  /** Back to the pointer: no drawing tool. */
  disarm(): void;
  /** The chart element the pointer reads on. */
  target: HTMLElement | undefined;
  cleanups: Array<() => void>;
}

export interface RailCursors {
  button: HTMLButtonElement;
  /** Put the stored mode on the chart: on mount and after a restore. */
  apply(): void;
  refresh(): void;
}

export function railCursors(d: RailCursorDeps): RailCursors {
  const { ctx, target } = d;
  const doc = ctx.document;
  const draw = ctx.draw;
  addWidgetStyles(doc, RAIL_CURSORS_CSS);
  const t = (key: string, fallback: string): string => widgetText(ctx, `schema.rail.cursor.${key}`, {}, fallback);
  const name = (m: RailCursorMode): string => (m === 'cross' ? t('cross', 'Cross') : m === 'dot' ? t('dot', 'Dot')
    : m === 'arrow' ? t('arrow', 'Arrow') : t('demo', 'Demonstration'));
  const erasing = (): boolean => draw.erasing();

  const button = d.makeBtn({
    cls: 'oac-rail__tool oac-rail__btn--cursors', glyphEl: chromeGlyph(doc, GLYPH[d.mode()]),
    tip: () => ({ title: erasing() ? t('eraser', 'Eraser') : name(d.mode()), chord: 'Esc', side: 'right' }),
    onClick: (e) => {
      if (e.detail !== 0 && (e.target as Element | null)?.closest?.('.oac-rail__chev') != null) { d.openMenu(button, rows()); return; }
      if (erasing()) draw.setEraser(false);
      d.disarm();
    },
    onContext: () => d.openMenu(button, rows()),
  });
  button.dataset.tools = '';
  const chev = h(doc, 'span', 'oac-rail__chev', { 'aria-hidden': 'true' });
  chev.appendChild(chromeGlyph(doc, 'chevron-right'));
  button.appendChild(chev);
  button.setAttribute('aria-haspopup', 'menu');

  const pick = (m: RailCursorMode): void => {
    if (erasing()) draw.setEraser(false);
    d.disarm();
    d.setMode(m);
    apply();
  };
  const rows = (): MenuRow[] => [
    ...RAIL_CURSOR_MODES.map((m): MenuRow => ({ label: name(m), icon: GLYPH[m], on: !erasing() && d.mode() === m, onSelect: () => pick(m) })),
    { label: t('eraser', 'Eraser'), icon: 'eraser', on: erasing(), onSelect: () => { draw.setEraser(true); refresh(); } },
  ];

  // ── the presenter's ring ───────────────────────────────────────────────
  let ring: HTMLElement | null = null;
  const ringAt = (e: Event): void => {
    if (ring === null || target === undefined) return;
    const at = target.getBoundingClientRect();
    ring.style.left = `${(e as PointerEvent).clientX - at.left}px`;
    ring.style.top = `${(e as PointerEvent).clientY - at.top}px`;
  };
  const onDown = (e: Event): void => {
    if (d.mode() !== 'demo' || erasing() || draw.activeTool() !== null || target === undefined || (e as PointerEvent).button !== 0) return;
    ring ??= h(doc, 'div', 'oac-presenter');
    target.appendChild(ring);
    ringAt(e);
    doc.addEventListener('pointermove', ringAt, true);
    doc.addEventListener('pointerup', onUp, true);
  };
  const onUp = (): void => {
    ring?.remove();
    doc.removeEventListener('pointermove', ringAt, true);
    doc.removeEventListener('pointerup', onUp, true);
  };
  if (target !== undefined) {
    target.addEventListener('pointerdown', onDown, true);
    d.cleanups.push(() => { onUp(); target.removeEventListener('pointerdown', onDown, true); });
  }

  const apply = (): void => {
    const m = d.mode();
    ctx.chart.setCanvasOptions({ crosshair: { lines: m !== 'arrow' } });
    target?.style.setProperty('--oac-pointer-cursor', POINTER[m]());
    refresh();
  };
  const refresh = (): void => {
    const glyph = erasing() ? 'eraser' : GLYPH[d.mode()];
    if (button.dataset.glyph !== glyph) {
      button.dataset.glyph = glyph;
      // The face's glyph comes first; the chevron's comes after it.
      button.querySelector('.oac-glyph')?.replaceWith(chromeGlyph(doc, glyph));
    }
    // The eraser's cursor rides the armed tool's property, which the rail clears when a tool goes.
    if (erasing()) target?.style.setProperty('--oac-tool-cursor', eraserCursor());
    ctx.tips.refreshLabel(button);
  };
  d.cleanups.push(ctx.chart.on('draw:eraser', () => {
    if (!erasing() && target?.style.getPropertyValue('--oac-tool-cursor').includes('data:image') === true && draw.activeTool() === null) {
      target.style.removeProperty('--oac-tool-cursor');
    }
    refresh();
  }));

  return { button, apply, refresh };
}
