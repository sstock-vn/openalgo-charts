import type { Drawing } from '../draw/index.js';
import type { DrawingTemplate, DrawingTemplateCatalog, DrawingTemplateStore, DrawingTemplateValues } from '../workspace/index.js';
import { type WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
/** What the widget holds for a template store; see `createDrawingTemplates`. */
export interface DrawingTemplates {
    readonly store: DrawingTemplateStore;
    /** The catalog as last loaded or committed; null until the first load lands, or when it failed. */
    catalog(): DrawingTemplateCatalog | null;
    /** The saved templates of one tool, in the order they were saved. */
    templatesFor(tool: string): DrawingTemplate[];
    /** The look new drawings of `tool` start with, if one was saved. */
    defaultFor(tool: string): DrawingTemplateValues | undefined;
    /** The look of a drawing: every setting its schema declares, except the words it says and where it is. */
    capture(drawing: Drawing): DrawingTemplateValues;
    /** Apply a look to the editable drawings among `ids` as one undo step. Returns how many changed. */
    apply(ids: readonly string[], values: DrawingTemplateValues): number;
    /** Save the look of drawing `id` as its tool's default. */
    saveDefault(id: string): Promise<void>;
    /** Forget a tool's default. */
    clearDefault(tool: string): Promise<void>;
    /** Save the look of drawing `id` under `name`. */
    saveTemplate(id: string, name: string): Promise<DrawingTemplate>;
    removeTemplate(templateId: string): Promise<void>;
    /** Called after the held catalog changes. Returns the unsubscribe. */
    subscribe(listener: () => void): () => void;
    destroy(): void;
}
/**
 * Hold `store`'s catalog for the widget in `ctx` and give each drawing the
 * user places the default saved for its tool. `destroy` stops both.
 */
export declare function createDrawingTemplates(ctx: WidgetContext, store: DrawingTemplateStore): DrawingTemplates;
/** One row of a template menu, in the shape `openMenu` takes. */
export interface TemplateMenuRow {
    label: string;
    sub?: string | undefined;
    on?: boolean;
    disabled?: boolean;
    danger?: boolean;
    onSelect: () => void;
}
/**
 * The template rows for a selection: save as default, save by name, and
 * each saved template of the selection's tool to apply. A selection of
 * several tools has no one tool to save for or to offer templates of, and a
 * read-only one nothing to apply them to, so those rows are greyed.
 */
export declare function templateMenuRows(ctx: WidgetContext, templates: DrawingTemplates, ids: readonly string[], anchor: HTMLElement | undefined): Array<TemplateMenuRow | string>;
/**
 * Ask for a template name, then run `save` with it. The prompt stays open
 * with the reason when the save fails, so a name the store refused can be
 * changed rather than typed again.
 */
export declare function openTemplateNamePrompt(ctx: WidgetContext, anchor: HTMLElement | undefined, save: (name: string) => Promise<unknown>): PanelHandle;
export declare const DRAWING_TEMPLATES_CSS = "\n.oac-widget .oac-template-name { width: 300px; }\n.oac-widget .oac-template-name .oac-dialog__body { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; }\n.oac-widget .oac-template-name__label { color: var(--oac-mut); font-size: 11px; }\n.oac-widget .oac-template-name__input { width: 100%; }\n";
