/**
 * The go-to panel: a date, or a range of two, typed on the chart's own clock
 * and handed to a `DateNavigator` (through `navigate`) as UTC seconds.
 *
 * The fields read the chart's timezone rather than the browser's, for the
 * reason the alert expiry does: the axis the user reads is labelled in that
 * zone, so a date typed in any other would land hours away from the candle
 * they meant. A result that is not a clean placement keeps the panel open
 * with the reason, since the next thing the user does is change the date.
 * Bars a day or longer are named by their date alone, so their panel has no
 * time fields: a time could not change which bar a date names. Both choices
 * hold for one interval and one zone, so a change to either closes the panel.
 */
import type { WidgetContext } from './context.js';
import { type DateNavigationResult, type DateNavigationTarget } from './date-navigator.js';
import { type PanelHandle } from './form.js';
import { type WidgetTranslationOptions } from './localization.js';
export interface DateNavigationDialogOptions {
    /** Run one request. The panel reports the result and closes once it is placed. */
    navigate(target: DateNavigationTarget): Promise<DateNavigationResult>;
    /**
     * Abandon the panel's request. Called when the panel closes while that
     * request is still loading (dismissed, or closed by an interval or timezone
     * change), so the view cannot jump after the user has moved on; not called
     * when the panel closed because its chart was destroyed.
     */
    cancel?(): void;
    /**
     * A request already under way that this panel shows and reports as its own,
     * for a host whose history load rebuilds the chart and so closes the panel
     * that started it. A closed panel reports nothing.
     */
    pending?: {
        target: DateNavigationTarget;
        result: Promise<DateNavigationResult>;
    };
    onClose?(): void;
}
/**
 * The words for what a request came to when it fell short: history that
 * stops, a range wider than the chart, an interval with no dates, a failed
 * load. The go-to panel and the bottom bar's ranges both say these, so they
 * say them the same way; each keeps its own words for a clean placement and
 * for no data. Null for any other status.
 */
export declare function describeNavigation(ctx: WidgetTranslationOptions, result: DateNavigationResult, span: {
    from: string;
    to: string;
}): string | null;
/** Open the go-to panel below `anchor`, prefilled with the visible window or the pending request. */
export declare function openDateNavigation(ctx: WidgetContext, anchor: HTMLElement | undefined, options: DateNavigationDialogOptions): PanelHandle;
/** Styles for the go-to panel; part of the widget component sheet. */
export declare const DATE_NAVIGATION_CSS: string;
