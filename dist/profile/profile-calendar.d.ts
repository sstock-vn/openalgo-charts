/** Calendar parts of an instant on `zone`'s clock. */
export declare function partsIn(utcSeconds: number, zone: string): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
};
/** Minutes from local midnight in `zone`. */
export declare function minuteOfDay(utcSeconds: number, zone: string): number;
/**
 * Session group key for the chosen mode, on `zone`'s calendar.
 *
 * An identity, not a timestamp: bars sharing a key share a profile and nothing
 * outside the tier reads the value, so a day index is both cheaper than a
 * midnight and immune to the 169-hour week a DST changeover produces. A window
 * that crosses midnight (`startMinute > endMinute`) puts its morning with the
 * evening it opened on, so an overnight session is one profile, not two halves.
 */
export declare function sessionKey(utcSeconds: number, mode: 'day' | 'week' | 'month' | 'composite', zone: string, w?: {
    startMinute: number;
    endMinute: number;
}): number;
