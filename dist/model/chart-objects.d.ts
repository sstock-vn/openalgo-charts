import type { Chart } from '../core/chart.js';
import type { IndicatorDataStatus } from './indicator-registry.js';
export type ChartObjectKind = 'source' | 'indicator' | 'drawing' | 'profile' | 'group';
/**
 * Where a row paints on its pane, back to front: `below` the series (a drawing
 * sent behind them), in the `series` band (the price source, each study, and a
 * drawing placed directly above one of them), or `above` everything the series
 * band holds (drawings in front, the default).
 */
export type ChartObjectBand = 'below' | 'series' | 'above';
export interface ChartObjectCapabilities {
    readonly select: boolean;
    readonly visibility: boolean;
    readonly lock: boolean;
    readonly remove: boolean;
    readonly settings: boolean;
    readonly focus: boolean;
    readonly reorder?: boolean;
    readonly move?: boolean;
    /** Takes part in its pane's stack and can be moved in it with `place`. */
    readonly place?: boolean;
}
/** One immutable row in a chart's object inventory. */
export interface ChartObjectSnapshot {
    readonly id: string;
    readonly sourceId: string;
    readonly kind: ChartObjectKind;
    readonly name: string;
    readonly paneIndex: number;
    readonly visible: boolean;
    readonly locked?: boolean;
    readonly selected: boolean;
    readonly groupId?: string;
    readonly dataStatus?: Readonly<IndicatorDataStatus>;
    readonly capabilities: ChartObjectCapabilities;
    /** The band it paints in, for a row that is part of its pane's stack (see `stack`). */
    readonly band?: ChartObjectBand;
    /** For a drawing in the series band: the id of the source or study row it paints directly above. */
    readonly stackAbove?: string;
    /**
     * True for a drawing whose interval range leaves out the chart's interval,
     * and for a group all of whose drawings it leaves out: kept and listed so it
     * can be found, but not on the chart. `visible` stays the user's switch.
     */
    readonly hiddenOnInterval?: boolean;
}
/** State supplied by a host for an explicitly managed profile or source. */
export interface ChartObjectDefinition {
    kind: ChartObjectKind;
    name: string;
    /** Slot of the pane it belongs to; omitted means the price pane, wherever it sits. */
    paneIndex?: number;
    visible?: boolean;
    locked?: boolean;
    selected?: boolean;
    groupId?: string | undefined;
    dataStatus?: Readonly<IndicatorDataStatus> | undefined;
    /** Kept but not on the chart at its current interval; see `ChartObjectSnapshot.hiddenOnInterval`. */
    hiddenOnInterval?: boolean;
}
/** Actions are synchronous and offered only when their callback exists. */
export interface ChartObjectProvider {
    id: string;
    get(): ChartObjectDefinition | null;
    subscribe?(listener: () => void): () => void;
    select?(): void;
    setVisible?(visible: boolean): void;
    setLocked?(locked: boolean): void;
    remove?(): void;
    openSettings?(): void;
    focus?(): void;
    reorder?(direction: -1 | 1): boolean;
    move?(paneIndex: number): boolean;
}
/** Structural contract keeps the base tier independent of drawing code. */
export interface ChartObjectDrawing {
    id: string;
    tool: string;
    paneIndex: number;
    points: readonly {
        time: number;
        price: number;
    }[];
    visible?: boolean;
    locked?: boolean;
    zIndex?: number;
    /** The source or study it paints directly above, when it is placed in the series band. */
    stackAbove?: string;
    /**
     * The drawing tier's policy flags the inventory honours: `listed` false
     * leaves the drawing out, `selectable` false withholds select, and
     * `editable` false withholds hide, lock and remove.
     */
    policy?: {
        readonly selectable?: boolean;
        readonly editable?: boolean;
        readonly listed?: boolean;
    };
    /** The drawing's props; a string `name` there (the properties dialog's rename) names its row. Since 2.7.5. */
    props?: Readonly<Record<string, unknown>>;
}
export interface ChartObjectDrawingGroup {
    id: string;
    name: string;
    members: readonly string[];
}
export interface ChartObjectDrawingSource {
    drawings(): readonly ChartObjectDrawing[];
    get(id: string): ChartObjectDrawing | undefined;
    selection(): readonly string[];
    select(id: string | readonly string[] | null, additive?: boolean): void;
    update(id: string, patch: {
        visible?: boolean;
        locked?: boolean;
    }): void;
    remove(id: string): boolean;
    /** Delete several as one undo step; a group row holding an unlisted drawing needs it to offer remove. */
    removeMany?(ids: readonly string[]): void;
    reorder?(id: string, direction: -1 | 1): boolean;
    /**
     * Move a drawing directly above or below another drawing or a series-band
     * entry of its pane, as one undo step. Without it drawings cannot be placed.
     */
    placeInStack?(id: string, target: {
        drawing: string;
    } | {
        entry: string;
    }, where: 'above' | 'below'): boolean;
    groups?(): readonly ChartObjectDrawingGroup[];
    createGroup?(name: string, ids: readonly string[]): ChartObjectDrawingGroup | null;
    renameGroup?(id: string, name: string): boolean;
    removeGroup?(id: string, removeDrawings?: boolean): boolean;
    updateMany?(patches: ReadonlyArray<{
        id: string;
        patch: {
            visible?: boolean;
            locked?: boolean;
        };
    }>): void;
    /**
     * The ids of the drawings the chart's interval leaves off the chart. Each
     * one's row is marked `hiddenOnInterval` and offers no focus, which would
     * bring into view a place where nothing is drawn. Asked once per refresh,
     * as a list, so a large inventory costs one pass rather than a lookup per
     * row. Without it every drawing is shown.
     */
    hiddenOnInterval?(): readonly string[];
}
export interface ChartObjectsOptions {
    drawings?: ChartObjectDrawingSource;
    /** Opens the host's existing editor for a built-in object. */
    onSettings?(object: ChartObjectSnapshot): void;
    /**
     * A drawing row's name from its tool id, such as the draw registry's
     * display name. This tier cannot read that registry, so without it the
     * row is named from the id ("Trend line"). Since 2.5.10.
     */
    drawingName?(tool: string): string;
}
/** Shared object operations for widgets and custom terminals. No DOM is created. */
export declare class ChartObjects {
    private readonly _chart;
    private readonly _options;
    private readonly _off;
    private readonly _providers;
    private readonly _listeners;
    private _entries;
    /** Each drawing row's place among the drawings of its slot: its z-index, then its list position. */
    private _order;
    /**
     * The draw order the rows were last published with. A restack changes no
     * row, only the order `stack` reads, and a panel listing that order still
     * has to hear of it.
     */
    private _stackKey;
    private _publishedStackKey;
    private _rows;
    private _selected;
    private _destroyed;
    private _refreshing;
    private _pending;
    constructor(chart: Chart, options?: ChartObjectsOptions);
    /** Current immutable inventory, also refreshed for hosts with unsignalled provider state. */
    list(): readonly ChartObjectSnapshot[];
    get(id: string): ChartObjectSnapshot | undefined;
    /** Delivers current state immediately, then only inventory changes. */
    subscribe(listener: (objects: readonly ChartObjectSnapshot[]) => void): () => void;
    /** Provider IDs receive a custom: prefix and cannot replace built-in objects. */
    register(provider: ChartObjectProvider): () => void;
    /** Re-read explicitly registered host state without installing a polling timer. */
    refresh(): void;
    select(id: string | null, additive?: boolean): boolean;
    /** Pane targets include one new pane after the current stack. */
    paneCount(): number;
    /** The price pane's slot among the targets, so a list can name it wherever it sits. */
    primaryPaneIndex(): number;
    canReorder(id: string, direction: -1 | 1): boolean;
    reorder(id: string, direction: -1 | 1): boolean;
    move(id: string, paneIndex: number): boolean;
    /**
     * A pane's stack in paint order, back to front: drawings behind the series,
     * then each series-band entry (the price source, each study) followed by
     * the drawings placed directly above it, then the drawings in front. Group
     * rows, profiles and other rows outside the stack are not in it.
     */
    stack(paneIndex: number): readonly ChartObjectSnapshot[];
    /** Whether `place` would move `id` and paint the result. */
    canPlace(id: string, targetId: string, where: 'above' | 'below'): boolean;
    /**
     * Move a row directly above or below another row of its pane's stack. A
     * drawing goes anywhere in its pane: next to a drawing it joins that
     * drawing's slot, above an entry it is placed on that entry, below one it
     * goes on top of the slot under it. A source or study moves between whole
     * slots, taking the drawings placed on it along, since nothing can paint
     * between an entry and a drawing placed on it: such a move, one out of the
     * series band, and one across panes are refused, not approximated.
     */
    place(id: string, targetId: string, where: 'above' | 'below'): boolean;
    private _stackOf;
    /** The move `place` would make, or null for one it refuses or that changes nothing. */
    private _plan;
    canGroup(): boolean;
    /** Accept inventory ids so callers never need to strip provider prefixes. */
    createGroup(name: string, ids: readonly string[]): string | null;
    renameGroup(id: string, name: string): boolean;
    ungroup(id: string): boolean;
    setVisible(id: string, on: boolean): boolean;
    setLocked(id: string, on: boolean): boolean;
    remove(id: string): boolean;
    openSettings(id: string): boolean;
    focus(id: string): boolean;
    private _act;
    private _read;
    private _focusDrawing;
    /** Detach this observer and its providers, leaving chart objects in place. */
    destroy(): void;
}
