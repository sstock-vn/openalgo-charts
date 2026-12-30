import type { WorkspaceStore } from '../workspace/index.js';
import type { WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
/**
 * The saved templates, from the indicator picker's footer: each applies in
 * place of the chart's studies or beside them, and the chart's studies save
 * as a new one. Closes once a template is applied.
 */
export declare function openTemplatesMenu(ctx: WidgetContext, anchor: HTMLElement, store: WorkspaceStore): PanelHandle;
