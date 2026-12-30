/** A date and a time as the fields show them: `YYYY-MM-DD` and `HH:MM`, or `HH:MM:SS` when `seconds`. */
interface WallClock {
    date: string;
    time: string;
    seconds: boolean;
}
/** How a field reads what the user typed. */
interface WallClockReading {
    /**
     * A blank time reads as the start of the day, or as its last second, for a
     * field that allows one; without it a blank time does not read.
     */
    blank?: 'start' | 'end';
    /** A time written to the minute reads as that minute's last second, for an inclusive upper bound. */
    end?: boolean;
    /** Refuse a wall time a spring-forward skipped, rather than read the reading it maps to. */
    rejectSkipped?: boolean;
}
/** `time` on `zone`'s clock as the fields show it; seconds when asked, or by default when it has any. */
export declare function formatWallClock(time: number, zone: string, seconds?: boolean): WallClock;
/**
 * UTC seconds for a typed date and time on `zone`'s clock, or null when they
 * do not read: a malformed field, a field out of range, or a calendar date
 * that does not exist (the 31st of a 30-day month), which the calendar maths
 * would otherwise roll into the next month.
 */
export declare function parseWallClock(date: string, time: string, zone: string, opts?: WallClockReading): number | null;
export {};
