/**
 * `scales.valuesAt: 'visible'`: scrolled back into history, the axis tags
 * read the last bar on screen, a study's and the instrument's alike, while the
 * last-price tag stays on the latest price. Unset, every tag reads the latest bar.
 */
import { afterEach, describe, expect, it } from 'vitest';
import '../src/indicators/index';
import { Chart, type ChartOptions } from '../src/core/chart';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { RecordingContext } from './helpers/fake-ctx';

const charts: Chart[] = [];
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
});

// A climb from 100 to 199.5 in steps of half a unit, each bar closing up.
const BARS = Array.from({ length: 200 }, (_, i) => {
  const close = 100 + i * 0.5;
  return { time: 1_758_000_000 + i * 300, open: close - 0.25, high: close + 0.5, low: close - 0.75, close };
});

function mount(options: Partial<ChartOptions> = {}): Chart {
  const doc = fakeDocument();
  const chart = new Chart(doc.createElement('div') as unknown as HTMLElement, {
    document: doc,
    pixelRatio: () => 1,
    shortcuts: false,
    timeNavigator: false,
    theme: darkTheme,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    ...options,
  });
  charts.push(chart);
  chart.applySize(900, 640);
  chart.addSeries('candlestick').setData(BARS);
  return chart;
}

/** The axis text the price pane paints on a fresh frame. */
function texts(chart: Chart): string[] {
  const ctx = chart.panes()[0]!.base.ctx as unknown as RecordingContext;
  ctx.ops.length = 0;
  chart.invalidate((m) => m.invalidateGlobal(3));
  return ctx.ops.filter((o) => o.type === 'fillText').map((o) => o.text ?? '');
}

describe('axis tags read the last bar on screen', () => {
  it('tag the latest values by default, wherever the chart is scrolled', () => {
    const chart = mount();
    chart.setVisibleLogicalRange({ from: 20, to: 81 });
    // Bar 81 closes at 140.5; the latest, 199.5, is off the scale, so the axis carries no tag at all.
    const shown = texts(chart);
    expect(shown).not.toContain('140.5');
    expect(shown).not.toContain('199.5');
  });

  it("tag the bar at the right edge with valuesAt 'visible', and one tag at the latest bar", () => {
    const chart = mount();
    chart.setCanvasOptions({ scales: { valuesAt: 'visible' } });
    chart.setVisibleLogicalRange({ from: 20, to: 81 });
    expect(texts(chart)).toContain('140.5');
    // Half a bar further on, bar 82 is still past the edge: only its slot begins there.
    chart.setVisibleLogicalRange({ from: 20, to: 81.4 });
    expect(texts(chart)).toContain('140.5');
    chart.setVisibleLogicalRange({ from: 140, to: 199 });
    // Back at the latest bar the two are one tag, not two.
    expect(texts(chart).filter((t) => t === '199.5')).toHaveLength(1);
  });

  it('reads the bar itself where several share a pixel column', () => {
    const chart = mount({ timeScale: { minBarSpacing: 0.05 }, axisChrome: { valueTags: { stack: true } } });
    chart.primarySeries()!.setData(Array.from({ length: 4000 }, (_, i) => ({ ...BARS[i % 200]!, time: BARS[0]!.time + i * 300 })));
    chart.setCanvasOptions({ scales: { valuesAt: 'visible' } });
    chart.setVisibleLogicalRange({ from: 0, to: 3999 });
    // The column at the edge opens on an earlier bar, but the latest is the one on screen: no second tag for a past one.
    expect(texts(chart).filter((t) => t === '200')).toHaveLength(1);
  });
});
