import type { Chart } from '../core/chart.js';
import { TickSchedule, type TickBand } from './tick-schedule.js';
import { type MarketStatus, type SessionPhase, type SessionPhaseSpan } from './market-status.js';
export interface InstrumentCalendar {
    /** HHMM-HHMM[:days], with opening weekdays 1 (Sunday) through 7. */
    readonly sessions: readonly string[];
    /** Local opening dates replace weekly sessions. An empty list closes that date. */
    readonly exceptions?: Readonly<Record<string, readonly string[]>>;
    /**
     * Whole minutes of pre-open trading before each trading date's first
     * regular opening, 0 to 1439. Counted from the opening, so a shortened day,
     * a special session and a closed date move it with them.
     */
    readonly preMarketMinutes?: number;
    /** Whole minutes of post-close trading after each trading date's last regular close, 0 to 1439. */
    readonly postMarketMinutes?: number;
    /**
     * Extended hours of their own, such as an overnight session, written like
     * `sessions`. They open on their own days, except on a date the exceptions
     * close.
     */
    readonly extendedHours?: readonly string[];
}
/** Host-supplied market rules, separate from observations and saved user preferences. */
export interface InstrumentMetadata {
    readonly symbol: string;
    readonly exchange: string;
    readonly timezone: string;
    /** The minimum move: with `tickBands`, the schedule's common grid. */
    readonly priceTick: number;
    readonly pricePrecision: number;
    /**
     * Price-dependent ticks, supplied by the host from its venue's rules. Absent
     * means one tick at every price, which is `priceTick`.
     */
    readonly tickBands?: readonly TickBand[];
    /** In the order adapter's units. This is a grid, never a lot conversion factor. */
    readonly quantityStep: number;
    readonly intervals: readonly string[];
    readonly calendar: InstrumentCalendar;
    readonly hasOpenInterest?: boolean;
}
export interface InstrumentSession {
    /** Local opening date, including for an overnight window. */
    readonly date: string;
    /** UTC seconds, inclusive. */
    readonly open: number;
    /** UTC seconds, exclusive. */
    readonly close: number;
}
/**
 * Trading hours on their own: the calendar part of {@link InstrumentMetadata}
 * with the zone its times are written in, for a host that knows a venue's
 * hours but has no tick or quantity rules to supply.
 */
export interface SessionCalendarSpec extends InstrumentCalendar {
    /** IANA zone the session windows and exception dates are read in. */
    readonly timezone: string;
}
/**
 * Validated, detached trading hours: the calendar an {@link Instrument}
 * carries, without the price and quantity rules. Apply one to a chart so
 * times past the last bar follow the venue's sessions, and read it with the
 * same `sessionAt` and `sessionFrom`.
 */
export declare class SessionCalendar {
    /** The validated IANA zone. */
    readonly timezone: string;
    /** A frozen copy of the windows and exceptions, detached from the input. */
    readonly calendar: InstrumentCalendar;
    private readonly _hours;
    constructor(input: unknown);
    /** The window active at an instant. Closed dates and breaks return null, never inferred hours. */
    sessionAt(utcSeconds: number): InstrumentSession | null;
    /**
     * The window active at an instant, or else the next one to open, looking at
     * most about a year ahead. Null when nothing opens in that time.
     */
    sessionFrom(utcSeconds: number): InstrumentSession | null;
    /** The part of the trading day an instant falls in. */
    phaseAt(utcSeconds: number): SessionPhase;
    /**
     * The phases from one instant to another, as consecutive spans clipped to
     * the range, which may be at most 400 days long.
     */
    phaseSpans(fromUtcSeconds: number, toUtcSeconds: number): readonly SessionPhaseSpan[];
    /** The market status at an instant: pass `Date.now() / 1000` for now. */
    marketStatusAt(utcSeconds: number): MarketStatus;
    /**
     * Lay the chart's time axis past the last bar out in these hours, and
     * repaint, so a drawing already placed there moves to the time it now
     * means: `chart.setSessionCalendar(this)`, after checking the chart is
     * alive. `chart.dataLayer.setSessionCalendar` sets the same without asking
     * for a frame, for a host about to load bars or move the view anyway.
     */
    applyTo(chart: Chart): void;
}
/** Validated, detached rules. Construction does not change global intervals or chart defaults. */
export declare class Instrument {
    readonly metadata: InstrumentMetadata;
    /**
     * The validated `tickBands`, or null for a constant tick. A constant tick
     * has no schedule, so it keeps a single snapping rule, `priceTick`, on every
     * path: the order constraints, chart drags and anything the host builds.
     */
    readonly tickSchedule: TickSchedule | null;
    private readonly _hours;
    constructor(input: unknown);
    /** Provider tokens are exact: a feed may distinguish monthly M from minute m. */
    supportsInterval(code: string): boolean;
    /** Formats display only. The source bars retain their unrounded values. */
    formatPrice(value: number): string;
    /** Resolve an active window. Closed dates and breaks return null, never inferred hours. */
    sessionAt(utcSeconds: number): InstrumentSession | null;
    /**
     * The window active at an instant, or else the next one to open, looking at
     * most about a year ahead. Null when nothing opens in that time.
     */
    sessionFrom(utcSeconds: number): InstrumentSession | null;
    /** The part of the trading day an instant falls in. */
    phaseAt(utcSeconds: number): SessionPhase;
    /**
     * The phases from one instant to another, as consecutive spans clipped to
     * the range, which may be at most 400 days long.
     */
    phaseSpans(fromUtcSeconds: number, toUtcSeconds: number): readonly SessionPhaseSpan[];
    /** The market status at an instant: pass `Date.now() / 1000` for now. */
    marketStatusAt(utcSeconds: number): MarketStatus;
    /** The host clears old bars and owns source loading; only metadata is applied here. */
    applyTo(chart: Chart, interval: string): void;
}
