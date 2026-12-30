import type { ChartState, ChartSettingsState, DataVariant, IndicatorState, LinkMissingPolicy, PaneState, PriceScaleId, PriceScaleState } from '../index.js';
import { hostOwnedStudy } from '../model/indicator-policy.js';
export { WorkspaceDocumentError } from './json.js';
export declare const WORKSPACE_VERSION = 1;
/** The last pane slot a portable document may name: 32 panes, slots 0 to 31. Internal. */
export declare const MAX_PANE_SLOT = 31;
/** The most studies one chart or template may hold. Internal. */
export declare const MAX_STUDIES = 256;
export type WorkspaceKind = 'workspace' | 'indicator-template';
export type WorkspaceSettings = Record<string, string | number | boolean>;
export type WorkspaceChartState = ChartState & ChartSettingsState & {
    timezone?: string;
};
export interface WorkspaceComparison {
    id: string;
    symbol: string;
    exchange: string;
    color?: string;
    visible: boolean;
}
export interface WorkspaceSlot {
    paneId: string;
    row: number;
    column: number;
    rowSpan: number;
    columnSpan: number;
}
export interface WorkspacePane {
    id: string;
    symbol: string;
    exchange: string;
    interval: string;
    chartType: string;
    /** Which of the provider's series the chart showed. Absent is the provider's default. */
    variant?: DataVariant;
    chart: WorkspaceChartState;
    settings: WorkspaceSettings;
    volume: boolean;
    magnet: 'off' | 'weak' | 'strong';
    stay: boolean;
    comparisons: WorkspaceComparison[];
    comparisonMode: 'price' | 'percent';
    historyPeriod?: string | undefined;
    /**
     * The id of the named link group this chart is in, one of `sync.groups`.
     * Absent: in no group when the desk declares groups, and in the desk's one
     * group when it declares none, which is how every earlier workspace reads.
     */
    linkGroup?: string;
}
/**
 * The channels one link group links on, named as `LinkOptions` names them, so
 * a group's flags open as a `LinkGroup` without translation. The first four
 * have been written since the first release and stay required; the rest are
 * optional, and absent reads as the engine's default (off, and 'nearest').
 */
export interface WorkspaceLinkChannels {
    crosshair: boolean;
    viewport: boolean;
    symbol: boolean;
    interval: boolean;
    appearance?: boolean;
    /** The chart type (candles, bars, a line) follows. */
    chartType?: boolean;
    /** Drawings are shared between the group's charts on the same instrument. */
    drawings?: boolean;
    /** What a follower does with an instant it has no bar for. */
    whenMissing?: LinkMissingPolicy;
}
/** A named link group: the charts whose `linkGroup` is its id link on its own channels. */
export interface WorkspaceLinkGroup extends WorkspaceLinkChannels {
    /** What each chart's `linkGroup` names: 1 to 100 characters, unique in the workspace. */
    id: string;
    /** What a person called the group: 1 to 120 characters. */
    name: string;
}
/** How the charts of a workspace link to each other. */
export interface WorkspaceSync extends WorkspaceLinkChannels {
    /**
     * Named link groups, up to 16. Absent: the whole desk is one group on the
     * channels above, as every workspace saved before groups is. Present, even
     * empty: each chart is in the group its `linkGroup` names or in none, and
     * each group links on its own channels. The channels above then only tell a
     * reader that predates groups what to apply to the whole desk, so a writer
     * turns one on there only when every chart can follow it together.
     */
    groups?: WorkspaceLinkGroup[];
}
export interface WorkspacePayload {
    layout: {
        rows: number;
        columns: number;
        slots: WorkspaceSlot[];
        preset?: string;
        rowWeights?: number[];
        columnWeights?: number[];
    };
    panes: WorkspacePane[];
    activePaneId: string;
    sync: WorkspaceSync;
}
interface DocumentMetadata {
    version: 1;
    id: string;
    name: string;
    createdAt: number;
    updatedAt: number;
}
export interface WorkspaceDocument extends DocumentMetadata, WorkspacePayload {
    kind: 'workspace';
}
/** How `parseWorkspaceDocument` and `parseWorkspacePayload` read a document. */
export interface WorkspaceParseOptions {
    /**
     * False drops each drawing's and each study's `policy`. A policy is how a
     * host keeps its own objects from the user (read-only, unselectable,
     * unlisted), so a document from a file, a link or another account, which
     * is anyone's, should arrive without one: pass false for it, as
     * `importDocument` does. The default keeps them, because hosts read their
     * own saved state through these parsers too. Since 2.7.3.
     */
    keepPolicy?: boolean;
}
export interface IndicatorTemplatePlotBinding {
    instanceId: string;
    plotKey: string;
    paneIndex: number;
    scaleId: PriceScaleId;
}
/**
 * Pane and scale relationships of a portable template. Pane 0 is always the
 * price pane and the study panes follow in their chart order, whatever slot
 * the price pane held on the chart that was captured: a template applies the
 * same way to a chart that keeps its price pane at the top and to one that
 * keeps it below its studies.
 */
export interface IndicatorTemplateLayout {
    panes: PaneState[];
    plots: IndicatorTemplatePlotBinding[];
    primaryScaleId?: PriceScaleId;
}
export interface IndicatorTemplatePayload {
    indicators: IndicatorState[];
    layout?: IndicatorTemplateLayout;
}
export type IndicatorTemplateInput = IndicatorState[] | IndicatorTemplatePayload;
export interface IndicatorTemplateDocument extends DocumentMetadata, IndicatorTemplatePayload {
    kind: 'indicator-template';
}
/** Keep repeated/custom descriptor IDs; availability is checked by the applying host. */
export declare function parseIndicatorStates(input: unknown): IndicatorState[];
export { hostOwnedStudy };
/**
 * A scale whose range owner is leaving lets go of the range. An owner the
 * user set by hand leaves the scale as the user had it; otherwise the scale
 * fits again. Internal, shared with the template planner.
 */
export declare function releaseScaleOwner(scale: PriceScaleState): void;
/** Internal shared normalization; only metadata declares portable graph edges. */
export declare function parseTemplateIndicatorStates(input: unknown): IndicatorState[];
/** Validate and detach portable study settings and optional pane/scale relationships. */
export declare function parseIndicatorTemplatePayload(input: unknown): IndicatorTemplatePayload;
/** Validate, detach and project a portable chart-only workspace. Policies are kept unless `options.keepPolicy` is false. */
export declare function parseWorkspaceDocument(input: unknown, options?: WorkspaceParseOptions): WorkspaceDocument;
export declare function parseWorkspacePayload(input: unknown, options?: WorkspaceParseOptions): WorkspacePayload;
export declare function parseIndicatorTemplate(input: unknown): IndicatorTemplateDocument;
/** Explicit migration of the existing single-widget state, the host's own, so policies are kept; no input is modified. */
export declare function migrateWidgetWorkspace(input: unknown, meta: {
    id: string;
    name: string;
    now: number;
}): WorkspaceDocument;
