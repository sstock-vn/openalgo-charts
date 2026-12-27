/**
 * `RailOptions.tips`: the rail's tips as one line with a
 * host hint per tool and no chord, or the stacked default as before.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars: Bar[] = Array.from({ length: 30 }, (_, i) => ({ time: T0 + i * 86400, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function tipOf(rail: WidgetOptions['rail']): FakeElement {
  const doc = fakeWidgetDocument();
  const w = createWidget(fakeContainer(doc) as unknown as HTMLElement, {
    document: doc as unknown as Document,
    pixelRatio: () => 1,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    rail,
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars);
  live.push(w);
  const root = w.root as unknown as FakeElement;
  root.rect = { left: 0, top: 0, width: 800, height: 600 };
  fire(root, 'pointerenter');
  const lines = root.querySelector('.oac-rail__group[data-group="lines"]') as FakeElement;
  w.context.tips.show(lines as unknown as HTMLElement);
  return root.querySelector('.oac-tip') as FakeElement;
}

describe('rail tips', () => {
  it('inline tip is one line with the hint and no chord', () => {
    const tip = tipOf({ tips: { layout: 'inline', chord: false, hint: (tool) => (tool === 'trend-line' ? 'Click and drag' : undefined) } });
    expect(tip.classList.contains('oac-tip--inline')).toBe(true);
    expect(tip.querySelector('.oac-tip__chord')).toBeNull();
    expect(tip.querySelector('.oac-tip__sub')!.textContent).toBe('Click and drag');
    expect(tip.textContent).toContain('Trend Line');
  });

  it("a tool without a hint keeps the rail's own line", () => {
    const tip = tipOf({ tips: { hint: () => undefined } });
    expect(tip.querySelector('.oac-tip__sub')!.textContent).toContain('chevron');
  });

  it('defaults unchanged: stacked, with the chord', () => {
    const tip = tipOf({});
    expect(tip.classList.contains('oac-tip--inline')).toBe(false);
    expect(tip.querySelector('.oac-tip__chord')).not.toBeNull();
  });
});
