type CalendarPeriod = 'week' | 'month' | 'quarter' | 'year';
/**
 * Whether `now` opens a new `period` after `prev`, on the calendar of `zone`.
 * Index arithmetic rather than a day-of-week test: a holiday, a half session or
 * a feed outage can drop the bar that sits on the boundary, and comparing
 * indices still catches the crossing.
 */
export declare function periodBoundary(period: CalendarPeriod, zone: string): (prev: number, now: number) => boolean;
export {};
