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

const DAY = 86400;
/** Spacing around a day that still counts as daily (a daylight-saving day is 23 or 25 hours). */
const DAILY_MIN = DAY * 0.9;
const DAILY_MAX = DAY * 1.1;
/** Weeks the tail has to cover before an empty weekday is trusted. */
const MIN_WEEKS = 3;

/**
 * A generator of the next future bar time after the last of `tail`, or null
 * when the tail is not a daily feed with days it never trades (intraday,
 * weekly, seven days a week, or too short to tell).
 */
export function weekPatternSlots(tail: readonly number[], median: number): (() => number) | null {
  if (!(median >= DAILY_MIN && median <= DAILY_MAX) || tail.length < 2) return null;
  const last = tail[tail.length - 1]!;
  if ((last - tail[0]!) / DAY < MIN_WEEKS * 7) return null;
  const trades = new Array<boolean>(7).fill(false);
  for (const t of tail) trades[(((Math.round((t - last) / DAY)) % 7) + 7) % 7] = true;
  const open = trades.filter(Boolean).length;
  if (open === 7 || open === 0) return null;
  let day = 0;
  return () => {
    do day++;
    while (!trades[day % 7]);
    return last + day * DAY;
  };
}
