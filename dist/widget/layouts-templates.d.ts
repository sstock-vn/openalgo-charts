import type { IndicatorTemplateDocument, IndicatorTemplateInput, WorkspaceStore } from '../workspace/index.js';
import type { WidgetContext } from './context.js';
import { hostOwnedStudy } from '../model/indicator-policy.js';
export type IndicatorTemplateApplyMode = 'replace' | 'append';
/** Internal: give the widget in `ctx` its template store, or take it away. */
export declare function bindTemplateStore(ctx: WidgetContext, store: WorkspaceStore | undefined): void;
/** Internal: the store the widget in `ctx` was given, if any. */
export declare function templateStoreOf(ctx: WidgetContext): WorkspaceStore | undefined;
/**
 * Apply a template to the chart in `ctx`: `replace` puts its studies in place
 * of the user's (a study the host keeps stays), `append` adds them in new
 * panes. False when appending found nothing to add. A failure puts the chart
 * back as it was and throws.
 */
export declare function applyIndicatorTemplate(ctx: Pick<WidgetContext, 'chart' | 'history'>, store: WorkspaceStore, template: IndicatorTemplateInput, mode: IndicatorTemplateApplyMode, label?: string): boolean;
/**
 * A study the host keeps from the user (one the user cannot see or remove) is
 * the host's: no template holds it. The rule is the workspace tier's template
 * parser's, taken from the base by path; the menu imports it under this name.
 */
export { hostOwnedStudy as hostKept };
/**
 * Save the user's studies on the chart as a template: with their panes and
 * scales when the store can capture them, else as the plain study list.
 * Rejects when the chart has none of the user's own, rather than store an
 * empty template.
 */
export declare function saveIndicatorTemplate(ctx: Pick<WidgetContext, 'chart'>, store: WorkspaceStore, name: string): Promise<IndicatorTemplateDocument>;
