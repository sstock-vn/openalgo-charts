/**
 * The favourites bar (`RailOptions.favoritesBar`): the starred tools in a
 * floating bar over the chart, in place of the pins in the
 * rail. A grip drags it anywhere on the chart, a rail control
 * (`'favorites-bar'`) shows and hides it, and both the spot and the shown
 * state live in the rail's preferences, so they survive a reload.
 */
import { type WidgetContext } from './context.js';
import { type RailBtnSpec, type RailModePrefs } from './rail-controls.js';
export interface FavoritesBarDeps {
    /** False makes every call a no-op: the pins stay in the rail. */
    on: boolean;
    /** The chart element the bar floats over; none means no bar. */
    frame: HTMLElement | undefined;
    prefs(): RailModePrefs;
    save(): void;
    makeBtn(spec: RailBtnSpec): HTMLButtonElement;
}
export interface FavoritesBar {
    /** Put the buttons `make` builds (one per starred tool) in the bar. False, building none, when there is no bar and the rail keeps them. */
    render(make: () => HTMLElement[]): boolean;
    /** The tool buttons in the bar, for the rail's armed state. */
    buttons(): HTMLElement[];
    /** The rail control that shows and hides the bar, or undefined without a bar. */
    control(): HTMLButtonElement | undefined;
    destroy(): void;
}
/** Mount the favourites bar over `deps.frame`, or a stand-in that leaves the pins to the rail. */
export declare function mountFavoritesBar(ctx: WidgetContext, deps: FavoritesBarDeps): FavoritesBar;
