/**
 * Point & Figure renderer (ARCHITECTURE.md §6A). Each column Bar (from the P&F
 * transform) is drawn as a stack of X (up) or O (down) glyphs over its price
 * range.
 *
 * The box size comes from the column itself (`PointFigureColumn.boxSize`), so
 * variable-box modes (percent / ATR) render correctly and a mismatched
 * `style.boxSize` can no longer desync the glyph stack from the data.
 * `style.boxSize` remains a fallback for hand-built column data, and failing
 * that the box is inferred from the shortest column in view.
 *
 * Glyph rows are walked by **integer box index**, not by accumulating `+= box`
 * (30 steps of 0.05 lands on 101.49999999999991, which used to drop or
 * duplicate the top glyph of tall columns). Rows outside the plot are culled.
 */
import type { DrawItem } from '../model/chart-type-registry.js';
import type { SeriesStyle } from './series-style.js';
export declare function drawPointFigure(ctx: CanvasRenderingContext2D, items: readonly DrawItem[], toY: (v: number) => number, barSpacing: number, dpr: number, style: SeriesStyle, plotHeight?: number): void;
