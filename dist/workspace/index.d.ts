/** Optional, DOM-free contracts for named workspaces, indicator templates, watchlists and drawing templates. */
export { WORKSPACE_VERSION, WorkspaceDocumentError, parseWorkspaceDocument, parseWorkspacePayload, parseIndicatorTemplate, parseIndicatorTemplatePayload, parseIndicatorStates, migrateWidgetWorkspace, } from './documents.js';
export { WorkspaceRepository, WorkspaceConflictError, parseWorkspaceCatalog } from './repository.js';
export type { WorkspaceCatalog, WorkspaceStorage, WorkspaceStore, WorkspaceRepositoryOptions, WorkspaceOperationOptions, WorkspaceOpenOptions, } from './repository.js';
export { createMemoryWorkspaceStorage } from './memory.js';
export { createIndexedDbWorkspaceStorage } from './indexed-db.js';
export type { IndexedDbWorkspaceStorage, IndexedDbCatalogStorage } from './indexed-db.js';
export { WatchlistRepository, WatchlistConflictError, parseWatchlistCatalog, watchlistKey, createMemoryWatchlistStorage, createIndexedDbWatchlistStorage, } from './watchlists.js';
export type { Watchlist, WatchlistEntry, WatchlistCatalog, WatchlistStorage, WatchlistStore, WatchlistOperationOptions, WatchlistRepositoryOptions, IndexedDbWatchlistStorage, } from './watchlists.js';
export { DrawingTemplateRepository, DrawingTemplateConflictError, parseDrawingTemplateCatalog, parseDrawingTemplateValues, createMemoryDrawingTemplateStorage, createIndexedDbDrawingTemplateStorage, } from './drawing-templates.js';
export type { DrawingTemplate, DrawingTemplateLevel, DrawingTemplateValue, DrawingTemplateValues, DrawingToolDefault, DrawingTemplateCatalog, DrawingTemplateStorage, DrawingTemplateStore, DrawingTemplateOperationOptions, DrawingTemplateRepositoryOptions, IndexedDbDrawingTemplateStorage, } from './drawing-templates.js';
export { planIndicatorTemplate } from './templates.js';
export type { IndicatorTemplateMode } from './templates.js';
export { captureIndicatorTemplate, planIndicatorTemplateState } from './template-layout.js';
export type { IndicatorTemplateApplyOptions, IndicatorTemplatePlan } from './template-layout.js';
export type { WorkspaceKind, WorkspaceSettings, WorkspaceChartState, WorkspaceComparison, WorkspaceSlot, WorkspacePane, WorkspacePayload, WorkspaceParseOptions, WorkspaceSync, WorkspaceLinkChannels, WorkspaceLinkGroup, WorkspaceDocument, IndicatorTemplateDocument, IndicatorTemplateInput, IndicatorTemplatePayload, IndicatorTemplateLayout, IndicatorTemplatePlotBinding, } from './documents.js';
