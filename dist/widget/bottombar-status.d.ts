/**
 * The market status and the clock as words: what the bottom bar, the status
 * line and the phone layout's sheet print from a session calendar.
 *
 * The status is read from the chart's own calendar
 * (`chart.dataLayer.sessionCalendar`), never from a clock rule of the
 * widget's: the calendar knows the venue's zone, its weekly hours, its closed
 * dates and its pre and post hours, and a guess from the wall clock knows none
 * of them. A calendar that cannot answer, such as one whose window a clock
 * change removes, reads as no status at all rather than stopping the chrome.
 */
import { type Chart, type MarketStatus, type SessionCalendarSource, type SessionPhase } from '../index.js';
import { type WidgetTranslationOptions } from './localization.js';
/** The status as the chrome prints it. */
export interface MarketStatusReading {
    readonly phase: SessionPhase;
    /** The state: "Market open", "Pre-open", "Holiday". */
    readonly label: string;
    /** What comes next, on the chart's clock: "closes 15:30", "opens Mon 09:15". Empty when nothing is due within 14 days. */
    readonly detail: string;
}
/** The chrome glyph for a phase, from the draw tier's icon set. */
export declare const PHASE_GLYPHS: Readonly<Record<SessionPhase, string>>;
/** `UTC+5:30`, `UTC-4`, `UTC`: the offset a zone is at, at an instant, in the form a clock labels it. */
export declare function utcOffsetLabel(utcSeconds: number, zone: string): string;
/** The clock as the bar shows it: `14:32:05` on the chart's zone. */
export declare function clockText(utcSeconds: number, zone: string, seconds?: boolean): string;
/** The status as words, the next change on the chart's clock. */
export declare function marketStatusReading(ctx: WidgetTranslationOptions & {
    readonly locale?: string | undefined;
}, status: MarketStatus, nowSec: number, zone: string): MarketStatusReading;
/**
 * A market status held until it can change. Laying a calendar's dates out
 * costs a good deal more than reading a clock, and a readout asks every
 * second, so the status is worked out again only when the calendar is
 * replaced, when its next change comes, or once a day for one that holds.
 */
export declare class MarketStatusHold {
    private _calendar;
    private _status;
    private _from;
    private _until;
    /** The status at `nowSec` from `calendar`, or null without one that lays out phases, or one that fails to. */
    read(calendar: SessionCalendarSource | null, nowSec: number): MarketStatus | null;
    /** When the held status next needs reading again, in UTC seconds. */
    until(): number;
}
/** Whether the chart's switches let a readout show the session state (the settings dialog's "Session state"). */
export declare function sessionStateShown(chart: Chart): boolean;
