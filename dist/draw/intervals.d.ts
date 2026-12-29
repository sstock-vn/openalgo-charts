/**
 * Visibility per interval: the intervals a drawing shows on.
 *
 * A level drawn on the hourly chart is often noise on the one minute chart and
 * too fine to matter on the weekly one, so a drawing may carry a range of
 * intervals, `{ from: '1m', to: '1h' }`, and it is shown only while the
 * chart's interval lies inside it, both ends included. Outside it the drawing
 * is kept, saved and undone like any other; it is simply not on the chart, so
 * nothing paints it, hit-tests it or sweeps it up in a box or an eraser drag.
 *
 * The rules, each chosen so that a range can only ever hide a drawing the user
 * asked to hide:
 *
 * - Intervals compare by the length of their bars, read from the interval
 *   registry, so `60m` and `1h` are one interval and a host's own codes
 *   (registered with `registerInterval`) take part like the built-in ones. A
 *   calendar interval counts a mean month per month: it has no fixed length,
 *   but a month is still longer than a week and shorter than a quarter.
 * - The range is the span between its two bounds, whichever way round they
 *   are written, and an absent bound is no limit on that side.
 * - A bound nothing resolves to a length (an unknown code, a tick or a volume
 *   interval) imposes no limit either. So does a chart interval of that kind,
 *   or none at all: a bar that closes on trade flow has no place on a scale of
 *   time, and a drawing is never hidden for a comparison that cannot be made.
 *
 * Reading a stored range (`readIntervalRange`) consults nothing, so the
 * migration that calls it stays pure: a host may register its intervals after
 * a layout is restored, as it may register a plugin tool.
 */
import type { Drawing } from './types.js';
export { intervalLength, readIntervalRange } from './interval-units.js';
/**
 * The interval a data context names, or null when it names none: no context,
 * no `interval`, or a blank one.
 */
export declare function contextInterval(context: unknown): string | null;
/** Whether a `data:context` payload is that passing context. */
export declare const passingContext: (context: unknown) => boolean;
/**
 * A test of whether a drawing is shown on `interval`, with the interval
 * resolved once: the layers ask it of every drawing on every re-list.
 */
export declare function intervalFilter(interval: string | null | undefined): (drawing: Pick<Drawing, 'intervals'>) => boolean;
/**
 * Whether a drawing is shown on a chart whose interval is `interval`. A
 * drawing with no range is shown on every interval. For a host marking the
 * drawings a range hides (an objects panel, a settings preview) without a
 * controller at hand; `DrawingController.shownOnInterval` answers for the
 * chart the controller is on.
 */
export declare function drawingShownOnInterval(drawing: Pick<Drawing, 'intervals'>, interval: string | null | undefined): boolean;
/**
 * The document version that describes `drawings`: 4 when any carries the
 * units form, 3 when any carries an interval range, else 2. Writing the
 * lowest version that holds the content keeps every document without them
 * byte for byte what an earlier build wrote and reads, and an earlier
 * build's clipboard, which refuses a newer payload, still takes a copy of one.
 */
export declare function drawingsDocumentVersion(drawings: readonly Pick<Drawing, 'intervals'>[]): 2 | 3 | 4;
