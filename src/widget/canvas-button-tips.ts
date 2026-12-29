import { SCALE_TOGGLES } from './bottombar';
import { h, type WidgetContext } from './context';
import { widgetText } from './localization';

/** What a press on one of a pane's own buttons does to it as it stands. */
function paneWords(ctx: WidgetContext, paneIndex: number, action: string): string | null {
  const { chart } = ctx;
  switch (action) {
    case 'up':
      return widgetText(ctx, 'Move pane up');
    case 'down':
      return widgetText(ctx, 'Move pane down');
    case 'close':
      return widgetText(ctx, 'Remove pane');
    case 'collapse':
      return widgetText(ctx, chart.paneCollapsed(paneIndex) ? 'Expand pane' : 'Collapse pane');
    case 'maximize':
      return widgetText(ctx, chart.maximizedPane() === paneIndex ? 'Restore panes' : 'Maximize pane');
    default:
      return null;
  }
}

/**
 * A study legend's eye, gear and cross, the cross on an order or position line,
 * and the buttons of a pane and of a price axis are painted on the canvas, with no element to carry a name, so the
 * chart's hover id raises the widget's tip at the pointer saying what a press
 * does. Returns the teardown.
 */
export function canvasButtonTips(ctx: WidgetContext, chartEl: HTMLElement): () => void {
  const spot = h(ctx.document, 'span', 'oac-tip-spot', { 'aria-hidden': 'true' });
  ctx.root.appendChild(spot);
  let said: string | null = null;
  const words = (id: string): string | null => {
    const sep = id.lastIndexOf('::');
    if (sep < 0) return null;
    const owner = id.slice(0, sep),
      action = id.slice(sep + 2);
    // The trade tier's lines hit-test as order: and position:, the chart's own trading layer as ord: and pos:.
    if (/^(?:ord|order):/.test(owner)) return action === 'close' ? widgetText(ctx, 'Cancel order') : null;
    if (/^(?:pos|position):/.test(owner)) return action === 'close' ? widgetText(ctx, 'Close position') : null;
    const paneAt = /^pane:(\d+)$/.exec(owner);
    if (paneAt !== null) return paneWords(ctx, Number(paneAt[1]), action);
    if (owner.startsWith('axis:')) {
      const toggle = SCALE_TOGGLES.find((t) => t.id === (action === 'log' ? 'log' : 'auto'))!; // the table holds both
      return widgetText(ctx, toggle.key, {}, toggle.label);
    }
    const study = owner.startsWith('indicator:') ? ctx.chart.indicators().find((item) => item.id === owner.slice('indicator:'.length)) : undefined;
    if (study === undefined) return null;
    const name = study.name;
    return action === 'hide'
      ? widgetText(ctx, study.visible() ? 'Hide {name}' : 'Show {name}', { name })
      : action === 'settings'
        ? widgetText(ctx, 'Settings for {name}', { name })
        : action === 'close'
          ? widgetText(ctx, 'Remove {name}', { name })
          : null;
  };
  ctx.tips.attach(spot, () => (said === null ? null : { title: said, side: 'bottom' }));
  const move = (e: PointerEvent): void => {
    const root = ctx.root.getBoundingClientRect();
    spot.style.left = `${e.clientX - root.left}px`;
    spot.style.top = `${e.clientY - root.top}px`;
  };
  chartEl.addEventListener('pointermove', move);
  const off = ctx.chart.on('hover', (payload) => {
    const id = (payload as { id: string | null }).id;
    said = id === null ? null : words(id);
    if (said !== null) ctx.tips.show(spot);
    else if (ctx.tips.target() === spot) ctx.tips.hide();
  });
  return () => {
    off();
    chartEl.removeEventListener('pointermove', move);
    spot.remove();
  };
}
