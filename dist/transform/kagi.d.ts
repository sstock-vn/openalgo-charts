/**
 * Kagi (ARCHITECTURE.md §6A). A continuous line that reverses direction only
 * after a move of at least `reversal`. Turning points are emitted as vertices.
 * Line thickness (yang/yin) is encoded in `volume` (1 = thick, 0 = thin) using
 * a simplified rule: thick once the line exceeds the previous up-turn (higher
 * shoulder), thin once it falls below the previous down-turn (lower waist).
 * The kagi renderer connects vertices with a stepped line of varying width.
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
export interface KagiOptions {
    /** Price move that turns the line. The constructor throws unless it is above 0. */
    reversal: number;
}
export declare class KagiTransform implements ISeriesTransform {
    private readonly _reversal;
    private _dir;
    private _ext;
    private _prevShoulder;
    private _prevWaist;
    private _thick;
    /** Time of the newest bar pushed, which the vertex still forming is dated at. */
    private _time;
    constructor(options: KagiOptions);
    reset(): void;
    clone(): KagiTransform;
    push(bar: Bar): Bar[];
    flush(): Bar[];
}
