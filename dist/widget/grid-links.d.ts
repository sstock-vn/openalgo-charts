/**
 * The chart grid's link groups: which charts link with which, on which
 * channels, and how a group reads and writes itself in a workspace.
 *
 * Each group is one engine `LinkGroup` (crosshair, time range, symbol,
 * interval, chart type, appearance) and one draw tier `DrawingLinkGroup`
 * that the link group's drawings switch lets each member join. A chart is in
 * one group or in none. The grid starts with one group holding every chart,
 * which is the whole desk linking as it did before groups existed, and it
 * writes a workspace exactly as it did then until the user makes a second
 * group, names one or takes a chart out.
 *
 * Three decisions carry it:
 *
 * - **A group lasts as long as its charts.** The grid drops a group the
 *   moment its last chart leaves, so no group keeps an instrument, interval or
 *   chart type nobody is showing for the next chart to adopt: a new group
 *   starts from the chart that makes it.
 * - **A group's letter is its own.** Letters are handed out as groups are
 *   made and kept, so group C stays C when group B empties; colour follows the
 *   letter and never carries the meaning alone.
 * - **Older readers get only what every chart can follow together.** With
 *   groups written, the flat channels a reader from before groups applies to
 *   the whole desk are on only when one group holds every chart; otherwise
 *   they are all off, which can neither refuse a desk nor pull one chart onto
 *   another's instrument.
 */
import { type Chart, type LinkChart, type LinkGroup, type LinkOptions, type ResolvedLinkOptions } from '../index.js';
import { DrawingLinkGroup } from '../draw/index.js';
import type { WorkspaceLinkChannels, WorkspacePayload, WorkspaceSync } from '../workspace/index.js';
import type { Widget } from './widget.js';
/** One link group as the grid reports it. */
export interface ChartGridLinkGroup {
    /** What each chart's `linkGroup` and a saved pane's `linkGroup` name. */
    readonly id: string;
    /** The group's name: the one given it, or `Group A` and on, in the host's language. */
    readonly name: string;
    /** The letter its charts are marked with, A to P. */
    readonly letter: string;
    readonly links: ResolvedLinkOptions;
    /** The pane ids of its charts, in reading order. */
    readonly cells: readonly string[];
}
/** What a link group holds besides its engine groups: the linked window, see grid.ts `fit`. */
export interface GridGroup<C = unknown> {
    readonly id: string;
    readonly letter: string;
    /** Null until someone names it: the name is then `Group {letter}` in whatever language shows it. */
    name: string | null;
    readonly links: LinkGroup;
    readonly drawings: DrawingLinkGroup;
    view: {
        from: number;
        to: number;
    } | null;
    keeper: C | null;
}
/** The slice of a grid cell the links drive. */
interface LinkedCell {
    readonly id: string;
    readonly widget: Widget;
    member: LinkChart;
    group: GridGroup | null;
}
/** The boolean channels, in the order a menu lists them and a document writes them. */
export type LinkChannel = 'crosshair' | 'viewport' | 'symbol' | 'interval' | 'chartType' | 'appearance' | 'drawings';
export declare const ALL_OFF: ResolvedLinkOptions;
/**
 * An instrument as the one string the link group compares. The exchange rides
 * inside it: one ticker on two exchanges is two instruments, and a bare ticker
 * would let a change of exchange alone pass the followers by.
 */
export declare const instrument: (symbol: string, exchange: string) => string;
/** A saved group's or desk's channels as link options; absent optional channels are off. */
export declare function channelsOf(sync: Partial<WorkspaceLinkChannels>): ResolvedLinkOptions;
/**
 * Why a payload's links cannot be honoured, or ''. Joining a linked group
 * converges its members, which would overwrite a chart saved on another
 * instrument, interval or chart type, so a group that disagrees is refused.
 */
export declare function checkLinks(p: WorkspacePayload): string;
/**
 * A chart as its link group reaches it. A pan or zoom the chart did not make
 * itself (`own`: fresh bars, the grid, the group following another chart)
 * is not passed on, and a window the group sets goes through `follow`, so the
 * chart can tell that move from its own.
 */
export declare function linkMember(chart: Chart, own: () => boolean, follow: (move: () => void) => void): LinkChart;
/** The desk's link groups and who is in which. The grid owns the cells; this owns the groups. */
export declare class GridLinks<C extends LinkedCell> {
    private readonly defaults;
    groups: GridGroup<C>[];
    constructor(defaults?: LinkOptions);
    /** A new, empty group on the grid's channels with `links` over them, or null when every letter is taken. */
    create(options?: {
        id?: string | undefined;
        name?: string | null;
        links?: LinkOptions | undefined;
    }): GridGroup<C> | null;
    find(id: string): GridGroup<C> | undefined;
    /**
     * Put `cell` in `group`, out of the one it was in. A group with charts
     * converges the newcomer on the channels it links; the caller prunes the
     * group it left if that emptied it.
     */
    join(cell: C, group: GridGroup<C>): void;
    /** Take `cell` out of its group, keeping the drawings it already received. */
    leave(cell: C): void;
    /** Drop the groups no chart is in. */
    prune(cells: readonly C[]): void;
    destroy(): void;
    /** One group holding every chart under no name: the desk as it linked before groups. */
    trivial(cells: readonly C[]): boolean;
    /** The channels of `cell`'s group, or every channel off for a chart in none. */
    optionsOf(cell: C | null): ResolvedLinkOptions;
    /**
     * The `sync` a workspace saves. Flat channels only, until groups say more
     * than the flat ones can; an unnamed group is saved under the name it shows.
     */
    sync(cells: readonly C[], name: (group: GridGroup<C>) => string): WorkspaceSync;
}
/** The link groups as the public API reports them. */
export declare function describeGroups<C extends LinkedCell>(links: GridLinks<C>, cells: readonly C[], name: (group: GridGroup<C>) => string): ChartGridLinkGroup[];
export {};
