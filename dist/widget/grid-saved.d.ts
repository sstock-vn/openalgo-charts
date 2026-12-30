import type { WorkspacePayload, WorkspaceStore } from '../workspace/index.js';
import type { WidgetContext } from './context.js';
import type { ChartGrid, ChartGridApplyReport } from './grid.js';
import { type LayoutsController } from './layouts.js';
/** What the saved layouts read from the grid. */
interface GridSavedHost {
    readonly grid: ChartGrid;
    /** The grid's own persisted desk has landed. */
    readonly ready: Promise<void>;
    readonly workspaces?: WorkspaceStore | undefined;
    readonly layouts?: LayoutsController | false | undefined;
    /** The active chart's context over the grid's own layer: the menu opens there, and reports go to its status line. */
    context(): WidgetContext;
    /** Whether a desk was opened on the grid (`applyWorkspace`) since it was built. */
    opened(): boolean;
    /** `applyWorkspace`, keeping the documents of the instruments the charts are not showing. */
    apply(payload: WorkspacePayload): ChartGridApplyReport;
}
/** What the grid holds of its saved layouts; internal. */
export interface GridSaved {
    readonly controller: LayoutsController;
    /** Open the Layouts menu under `anchor`, or bring the open one forward. */
    open(anchor: HTMLElement): void;
    /** What the held layout's status line says, for the control's tip. */
    status(): string;
    /** Write a change still inside autosave's quiet period: the page is being hidden or left. */
    flush(): void;
    destroy(): void;
}
/** The layouts the grid bar drives, or null when the host gave neither a store nor a controller. */
export declare function attachGridSaved(host: GridSavedHost): GridSaved | null;
export {};
