/**
 * Future bar times for a daily feed without a session calendar, from the
 * feed's own week: a day of the week on which the recent bars never trade is
 * left out of the future too, so three slots past a Friday land on a
 * Wednesday, counting trading days only, rather than on a Monday.
 *
 * The days are read relative to the last bar (`round((t - last) / day) mod 7`),
 * never from a clock or a zone: a Vietnamese session-day bar stamped at 17:00
 * UTC and a US one at 00:00 UTC both show their weekend as two empty places
 * in the week. A holiday leaves one week's place empty, not every week's, so it
 * does not remove a weekday; a host that wants holidays in the future sets a
 * calendar, which `DataLayer` asks first.
 */
/**
 * A generator of the next future bar time after the last of `tail`, or null
 * when the tail is not a daily feed with days it never trades (intraday,
 * weekly, seven days a week, or too short to tell).
 */
export declare function weekPatternSlots(tail: readonly number[], median: number): (() => number) | null;
