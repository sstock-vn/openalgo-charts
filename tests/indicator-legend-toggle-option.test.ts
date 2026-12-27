import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chart, type ChartOptions } from '../src/core/chart';
import { registerIndicator } from '../src/model/indicator-registry';
import { fakeDocument, type FakeElement } from './helpers/fake-dom';
import type { RecordingContext } from './helpers/fake-ctx';

const charts: Chart[] = [];
let serial = 0;
const bars = [10, 20, 30].map((close, index) => ({ time: 1700000000 + index * 60, open: close, high: close, low: close, close }));

function fixture(options: Partial<ChartOptions> = {}) {
  vi.stubGlobal('window', {});
  const document = fakeDocument(),
    element = document.createElement('div') as unknown as FakeElement;
  const chart = new Chart(element, {
    document,
    pixelRatio: () => 1,
    shortcuts: false,
    timeNavigator: false,
    branding: false,
    animZoom: false,
    animAutoscale: false,
    raf: {
      schedule: (callback) => {
        callback();
        return 1;
      },
      cancel() {},
    },
    ...options,
  });
  charts.push(chart);
  chart.applySize(800, 600);
  chart.addSeries('line').setData(bars);
  return chart;
}

function study(chart: Chart) {
  const id = `legend-toggle-option-${++serial}`;
  registerIndicator({
    id,
    name: 'Study reading',
    placement: 'onchart',
    inputs: [],
    plots: [{ key: 'a', type: 'line', title: 'A' }],
    calc: (data) => ({ a: data.map((bar) => bar.close) }),
  });
  return chart.addIndicator(id, {});
}

function texts(chart: Chart): string[] {
  for (const pane of chart.panes()) (pane.top.ctx as unknown as RecordingContext).ops = [];
  chart.setGridOptions({ vertLines: true });
  return chart
    .panes()
    .flatMap((pane) => (pane.top.ctx as unknown as RecordingContext).ops.filter((op) => op.type === 'fillText').map((op) => op.text ?? ''));
}

afterEach(() => {
  for (const chart of charts.splice(0)) chart.destroy();
  vi.unstubAllGlobals();
});

describe('indicator legend fold row options', () => {
  it('draws the fold row with its default label when no option is given', () => {
    const chart = fixture();
    const api = study(chart);
    expect(texts(chart)).toContain('Indicators 1');
    // The fold row takes row 0, so the first study row is the next one down.
    expect(api.legend()?.options().row).toBe(1);
  });

  it('takes the host label for the fold row, so a host can word it in its own language', () => {
    const chart = fixture({ indicatorLegendLabel: (count) => `Studies on chart: ${count}` });
    study(chart);
    study(chart);
    const drawn = texts(chart);
    expect(drawn).toContain('Studies on chart: 2');
    expect(drawn.some((text) => text.startsWith('Indicators '))).toBe(false);
  });

  it('leaves the fold row out with indicatorLegendToggle false, and the study rows start at the legend offset', () => {
    const chart = fixture({ indicatorLegendToggle: false, legendOffset: { top: 30, left: 8 } });
    const api = study(chart);
    expect(texts(chart).some((text) => text.startsWith('Indicators '))).toBe(false);
    expect(api.legend()?.options()).toMatchObject({ row: 0, top: 30 });
  });

  it('still folds the study rows through setIndicatorLegendCollapsed without the fold row', () => {
    const chart = fixture({ indicatorLegendToggle: false });
    study(chart);
    expect(texts(chart)).toContain('Study reading');
    chart.setIndicatorLegendCollapsed(true);
    expect(texts(chart)).not.toContain('Study reading');
  });
});
