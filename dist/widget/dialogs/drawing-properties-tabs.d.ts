/**
 * The tabs of the drawing properties dialog: by default Style (every field)
 * and Coordinates (the anchors); a host lays out its own through
 * `DrawingPropertiesLayout.tabs` (Style, Text and Coordinates, say), each
 * fields tab taking the schema groups it names.
 */
import type { SettingsField } from '../../draw/index.js';
import type { WidgetContext } from '../context.js';
import { type FormHandle } from '../form.js';
import type { DrawingCoordinatesHandle } from './drawing-coordinates.js';
import type { DrawingVisibilityHandle } from './drawing-visibility.js';
import { type DrawingPropertiesTab } from './drawing-properties-layout.js';
/** The fields `tab` shows out of `fields`, given every tab of the dialog. */
export declare function fieldsOfTab(fields: readonly SettingsField[], tab: DrawingPropertiesTab, tabs: readonly DrawingPropertiesTab[]): SettingsField[];
export interface PropertiesTabs {
    /** Rebuild every fields tab for the current schema (a new selection, a read-only change). */
    render(): void;
    /** Re-read every form's values. */
    sync(values: Record<string, unknown>): void;
    /** Re-read the anchors, when their tab was opened. */
    refresh(): void;
    destroy(): void;
}
/**
 * Mount the tab row and the panes into `body`: one pane per fields tab, built
 * through `renderFields`, and the anchors' pane, built on first view (most
 * edits never open it).
 */
export declare function mountPropertiesTabs(ctx: WidgetContext, body: HTMLElement, spec: {
    opening: string | undefined;
    fields(): readonly SettingsField[];
    renderFields(pane: HTMLElement, fields: SettingsField[]): FormHandle | null;
    coordinates(pane: HTMLElement): DrawingCoordinatesHandle;
    visibility(pane: HTMLElement): DrawingVisibilityHandle;
}): PropertiesTabs;
