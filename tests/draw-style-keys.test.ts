/**
 * Every key `DrawingStyle` declares survives a save and a load, and a paste.
 * The readers are closed to the keys they know, so one they were not told of
 * is dropped in silence: a midline or a ladder's labels gone after a reload.
 */
import { describe, expect, it } from 'vitest';
import { migrateDrawings } from '../src/draw/migrate';
import { sanitizeDrawing } from '../src/draw/clipboard';
import type { DrawingStyle } from '../src/draw/types';

const STYLE: Required<DrawingStyle> = {
  color: '#111111',
  lineWidth: 2,
  lineStyle: 'dashed',
  fill: true,
  fillColor: '#222222',
  fillOpacity: 0.2,
  extendLeft: true,
  extendRight: true,
  showLabels: true,
  levels: [{ ratio: 0.5, color: '#333333', enabled: true }],
  accountSize: 1000,
  risk: 1,
  showStats: true,
  pressure: true,
  priceTag: 'axis',
  showTime: true,
  midline: true,
  midlineStyle: 'dotted',
  midlineWidth: 3,
  levelsFrom: 'end',
  levelLabel: 'ratio',
  levelPrice: 'parens',
  levelLabelSide: 'left',
  legStyle: 'dashed',
  legColor: '#444444',
  curve: 'centripetal',
};
const drawing = (style: unknown) => ({
  id: 'd1',
  tool: 'fib-retracement',
  paneIndex: 0,
  zIndex: 0,
  style,
  points: [
    { time: 1, price: 1 },
    { time: 2, price: 2 },
  ],
});
const loaded = (style: unknown): DrawingStyle | undefined => migrateDrawings([drawing(style)]).drawings[0]?.style;

describe('style keys through the readers', () => {
  it('a load keeps every declared key', () => {
    expect(loaded(STYLE)).toEqual(STYLE);
  });

  it('a paste keeps every declared key', () => {
    expect(sanitizeDrawing(drawing(STYLE))?.style).toEqual(STYLE);
  });

  it('an enum with a value it does not list is dropped, on a load and in a paste', () => {
    const bad = {
      midlineStyle: 'wavy',
      levelsFrom: 'middle',
      levelLabel: 1,
      levelPrice: 'before',
      levelLabelSide: 'right',
      legStyle: '',
      curve: 'cubic',
      priceTag: 'top',
    };
    expect(loaded(bad)).toEqual({});
    expect(sanitizeDrawing(drawing(bad))?.style).toEqual({});
  });
});
