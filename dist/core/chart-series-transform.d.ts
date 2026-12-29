/**
 * The chart's side of a series transform (`Chart.setSeriesTransform`):
 * turning one on or off, and forming a series' elements again on each tick.
 *
 * `registerSeriesTransform` installs it, and before anything is registered no
 * series can hold a transform, so a chart-only import, which registers
 * nothing, carries none of this. chart-series.ts keeps the map of runs, the
 * routing through it and the refusal of a spec when nothing is registered.
 */
import { type SeriesTransformDefinition } from '../model/series-transform.js';
/** Register a transform under the id a `SeriesTransformSpec` names it by. */
export declare function registerSeriesTransform(type: string, definition: SeriesTransformDefinition): void;
