/**
 * The chart history's captures and what differs between two of them
 * (history.ts): the snapshot a step holds of the chart, the field-by-field
 * diff that scopes what a press writes, and the entries the timeline keeps.
 * Pure and stateless, like the value helpers in history-values.ts, so they
 * live apart from the class that records and walks the steps.
 *
 * The two public types the model names, `ChartHistoryChange` and
 * `ChartHistoryCommand`, are declared here so this module reads nothing back
 * from history.ts; history.ts re-exports them, and the tier entry takes them
 * from there as before.
 */
import type { ChartSettingsValues, IndicatorPolicy, IndicatorSettings, PriceAxisSide, PriceScaleId, PriceScaleMode, PriceScaleOptions } from '../index.js';
import type { Drawing, DrawingsDocument } from '../draw/index.js';
/** What a step changes, for a label or a test. */
export type ChartHistoryChange = 'study-add' | 'study-remove' | 'study-settings' | 'study-visibility' | 'study-scale' | 'study-pane' | 'study-order' | 'chart-type' | 'series-scale' | 'pane-add' | 'pane-remove' | 'pane-order' | 'pane-weight' | 'pane-collapse' | 'axis' | 'settings' | 'drawing' | 'command';
/**
 * A host's own reversible step, for a change the history cannot observe or
 * make itself: a host that rebuilds its chart to switch the chart type. A
 * return of exactly `false`, or a throw, is a failure.
 */
export interface ChartHistoryCommand {
    label?: string | undefined;
    undo(): unknown;
    redo(): unknown;
}
export interface StudyShot {
    /** The history's name for the study (see `_nameOf`): its id, unless another study held that id first. */
    id: string;
    indicatorId: string;
    settings: IndicatorSettings;
    pane: number;
    visible: boolean;
    scale: PriceScaleId | null;
    plots: Record<string, PriceScaleId>;
}
/**
 * The chart-wide price scale defaults a pane added later starts from
 * (`chart.priceScaleDefaults()`), in the fields that describe the axis. They
 * move only with a chart-wide write, never with one axis changed from its own
 * menu, so they are captured apart from every pane's own scales.
 */
type ScaleDefaults = Partial<Pick<PriceScaleOptions, 'mode' | 'inverted' | 'marginTop' | 'marginBottom'>>;
export declare const DEFAULT_KEYS: readonly ['mode', 'inverted', 'marginTop', 'marginBottom'];
export interface AxisShot {
    side: PriceAxisSide;
    order: number;
    mode: PriceScaleMode;
    inverted: boolean;
    marginTop: number;
    marginBottom: number;
    auto?: boolean | undefined;
    lock?: boolean | undefined;
}
/**
 * `series` counts every series in the pane, a study's plots and a host's own
 * alike. A pane with none keeps the range its scales last had, and that range
 * is all that places its drawings, so it is held in `ranges` to make such a
 * pane again; it is a view, never compared. `host` marks a pane the host
 * made (for a primitive of its own, or a drawing placed there): like one
 * holding the host's series, history never makes or removes it.
 */
export interface PaneShot {
    key: number;
    weight: number;
    collapsed: boolean;
    series: number;
    axes: Record<string, AxisShot>;
    ranges?: Record<string, {
        min: number;
        max: number;
    }>;
    host?: boolean;
}
export interface Shot {
    full: boolean;
    type: string | null;
    scale: PriceScaleId | null;
    studies: StudyShot[];
    panes: PaneShot[];
    defaults: ScaleDefaults;
    settings?: ChartSettingsValues | undefined;
}
/**
 * What differs between two captures, field by field: the scope a step
 * reaches. A step writes these fields and no others, so a change the host
 * made to a neighbouring field since is still there after an undo.
 */
export interface Delta {
    type: boolean;
    scale: boolean;
    settings: string[];
    defaults: (keyof ScaleDefaults)[];
    studies: Map<string, StudyDelta>;
    kinds: Set<ChartHistoryChange>;
    order: boolean;
    paneOrder: boolean;
    panes: Map<number, PaneDelta>;
    /** Panes only the second capture has, and panes only the first has: what a step makes and removes. */
    born: number[];
    gone: number[];
}
/** A study present on one side only is `presence`; otherwise the fields that differ. */
export interface StudyDelta {
    presence: boolean;
    keys: string[];
    visible: boolean;
    scale: boolean;
    pane: boolean;
}
interface PaneDelta {
    weight: boolean;
    collapsed: boolean;
    axes: Map<string, (keyof AxisShot)[]>;
}
/** A drawing a removed pane took with it, and the pane it goes back on. */
export interface Orphan {
    pane: number;
    drawing: Drawing;
}
/**
 * A drawing step, by the number its controller holds it under, with the
 * drawings either side of it. A host that rebuilds its chart replaces the
 * controller, and the new one holds none of the old steps; such a step is
 * `detached` and is taken back from the two documents instead.
 */
export interface Step {
    id: number;
    before: DrawingsDocument;
    after: DrawingsDocument;
    detached: boolean;
}
export interface Part {
    label?: string | undefined;
    before?: Shot;
    after?: Shot;
    steps?: Step[];
    commands?: ChartHistoryCommand[];
    orphans?: Orphan[];
    linked?: boolean;
}
/** A transaction in progress: what it began from (again after an `ignore` inside it), and what it holds so far. */
export interface Tx {
    label?: string | undefined;
    before: Shot;
    steps: Step[];
    commands: ChartHistoryCommand[];
}
/** A group in progress; `redo` and `shifted` are what its entry took away, for a group that ends as no step. */
export interface Group {
    entry: Entry | null;
    label?: string | undefined;
    depth: number;
    redo?: Entry[];
    shifted?: Entry;
}
/**
 * One stretch of chart changes. `epoch` names the baseline its `before` was
 * measured from: changes on one baseline merge into one stretch, and one a
 * host's own change interrupted starts another, so taking the step back never
 * takes the host's change with it.
 */
interface Stretch {
    before: Shot;
    after: Shot;
    epoch: number;
}
export interface Entry {
    label?: string | undefined;
    changes: Stretch[];
    steps: Step[];
    commands: ChartHistoryCommand[];
    orphans: Orphan[];
    /**
     * The step announced an appearance change (`style:change`), which linked
     * charts follow; taking it back or applying it again announces the result.
     */
    linked?: boolean;
}
export declare const OBSERVED: readonly ['objects:change', 'indicatorRemoved', 'paneAdded', 'paneRemoved', 'paneMoved', 'paneCollapsed', 'paneResized', 'priceAxisMoved', 'priceAxisPlacementChanged', 'layout:change'];
/**
 * What the chart lets a step do, read against the chart the stretch starts
 * from. A study's policy is its host's, and no undo or redo overrides it: a
 * step leaves a protected study as the policy keeps it and does the rest of
 * what it records, the way the drawing history leaves a read-only drawing.
 */
export interface Rules {
    /** The policy the host holds now for the study a step names, on the chart or not. */
    policy(id: string): Readonly<IndicatorPolicy>;
    /** Whether the study is on the chart the stretch starts from. */
    present(id: string): boolean;
    /** Whether a step may bring the study back: not one its host took away, nor one it keeps from the user's remove. */
    returns(id: string): boolean;
    /** Whether putting one pane's stack into the order `to` records changes it, without two studies that may not move trading places. */
    order(to: Shot, pane: number): boolean;
}
/**
 * Captures compared on what both hold: settings and the view-driven axis
 * fields only in full ones. With `rules`, what the chart would refuse, and
 * what the chart the stretch starts from leaves nothing to do for, is left
 * out: the delta is then what a press can still do.
 */
export declare function diff(a: Shot, b: Shot, rules?: Rules): Delta;
export declare const empty: (d: Delta) => boolean;
/** The change that walking a step the other way makes. The rest read the same both ways. */
export declare const REVERSED: Partial<Record<ChartHistoryChange, ChartHistoryChange>>;
/** One stretch of a step as a press walks it. */
export interface Move {
    from: Shot;
    to: Shot;
    delta: Delta;
}
/**
 * The chart a stretch starts from, as far as the rules read it: the studies
 * on it by name, in the chart's stacking order, and the pane key each is on.
 * A press walks a step's stretches one after another, so each is read
 * against the chart the one before it leaves, never the chart before the press.
 */
export interface View {
    order: string[];
    pane: Map<string, number>;
}
/**
 * A study the steps name on a chart the history no longer follows: the id it
 * had and the policy its host last gave it. The study object itself would keep
 * that chart, and everything the study computed, alive for as long as a step
 * names it.
 */
export interface Former {
    readonly id: string;
    policy(): Readonly<IndicatorPolicy>;
}
export declare function former(study: Former): Former;
export declare const fail: (why: string) => never;
/** The panes of a partial capture with the view fields a full one adds, pane by pane and scale by scale. */
export declare function fill(panes: readonly PaneShot[], full: readonly PaneShot[]): PaneShot[];
export {};
