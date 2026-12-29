/**
 * Volume Profile family (ARCHITECTURE.md §6A, Family C). Volume-at-price grouped
 * into sessions (composite / day / week / month), with a POC and Value Area per
 * session and an optional buy/sell split.
 *
 * The buy/sell split is an honest OHLCV approximation: a bar's whole volume is
 * attributed to buyers when it closed up (`close >= open`) and to sellers when it
 * closed down. True bid/ask delta needs classified trades - see the
 * [Footprint](./footprint.ts). Set `deltaFromBarDirection: false` to keep volume
 * un-split (buy/sell/delta all zero).
 *
 * Visible-range volume profile = pass the visible slice of bars with
 * `session: 'composite'`. Pure and deterministic.
 */
import type { Bar } from '../model/bar.js';
export type VolumeProfileSession = 'composite' | 'day' | 'week' | 'month';
export interface VolumeProfileFamilyOptions {
    /** Price bucket size. */
    tickSize: number;
    /** Session grouping. `composite` builds one profile over all bars. */
    session: VolumeProfileSession;
    /** Value-area fraction of total volume (0..1). */
    valueAreaPercent: number;
    /** Split each bar's volume into buy/sell by bar direction (close >= open => buy). */
    deltaFromBarDirection: boolean;
    /**
     * IANA zone the day / week / month buckets resolve on. Defaults to
     * `Asia/Kolkata`, so a caller who passes nothing gets what it always did.
     */
    timezone?: string;
}
export declare const DEFAULT_VOLUME_PROFILE_FAMILY_OPTIONS: VolumeProfileFamilyOptions;
export interface VolumeProfileLevel {
    price: number;
    volume: number;
    buyVolume: number;
    sellVolume: number;
    /** buyVolume - sellVolume. */
    delta: number;
}
export interface VolumeProfileSessionResult {
    startTime: number;
    endTime: number;
    /** Price levels, sorted high -> low. */
    levels: VolumeProfileLevel[];
    /** Point of control (price with the most volume). */
    poc: number;
    vah: number;
    val: number;
    totalVolume: number;
    buyVolume: number;
    sellVolume: number;
    delta: number;
}
export interface VolumeProfileFamilyResult {
    sessions: VolumeProfileSessionResult[];
    options: VolumeProfileFamilyOptions;
}
/**
 * Volume profiles for `bars`, one per session. Out-of-range options are
 * repaired rather than refused: a `tickSize` not above 0 falls back to the
 * default, and `valueAreaPercent` is clamped to 0..1.
 */
export declare function computeVolumeProfileSessions(bars: readonly Bar[], options?: Partial<VolumeProfileFamilyOptions>): VolumeProfileFamilyResult;
