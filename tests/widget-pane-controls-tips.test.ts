/** What the painted pane and axis buttons say under the pointer. */
import { afterEach, beforeAll, expect, it } from 'vitest';
import '../src/indicators/index';
import { createWidget, type Widget } from '../src/widget/widget';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
const live: Widget[] = [];
afterEach(() => {
  for (const widget of live.splice(0)) widget.destroy();
});

it('say what a press does to the pane as it stands', () => {
  const doc = fakeWidgetDocument();
  const widget = createWidget(fakeContainer(doc) as unknown as HTMLElement, {
    document: doc as unknown as Document,
    pixelRatio: () => 1,
    raf: { schedule: () => 1, cancel: () => {} },
    symbol: 'AAA',
    interval: '1m',
    paneControls: 'corner',
  });
  live.push(widget);
  widget.chart.applySize(800, 600);
  widget.chart.addIndicator('rsi');
  const said: string[] = [];
  const show = widget.context.tips.show.bind(widget.context.tips);
  widget.context.tips.show = (target) => {
    show(target);
    said.push((widget.root as unknown as { querySelector(q: string): { textContent: string } | null }).querySelector('.oac-tip')?.textContent ?? '');
  };
  const over = (id: string): string | undefined => {
    said.length = 0;
    (widget.chart as unknown as { _emit(event: string, payload: unknown): void })._emit('hover', { id });
    return said[0];
  };
  expect(over('pane:1::up')).toContain('Move pane up');
  expect(over('pane:1::close')).toContain('Remove pane');
  expect(over('pane:1::collapse')).toContain('Collapse pane');
  expect(over('pane:1::maximize')).toContain('Maximize pane');
  widget.chart.maximizePane(1);
  expect(over('pane:1::maximize')).toContain('Restore panes');
  widget.chart.maximizePane(1);
  widget.chart.setPaneCollapsed(1, true);
  expect(over('pane:1::collapse')).toContain('Expand pane');
  expect(over('axis:0::log')).toContain('Logarithmic scale');
  expect(over('axis:0::autoFit')).toContain('Auto-fit to the data');
});
