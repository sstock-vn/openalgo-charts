import { mountContextMenu } from './context-menu.js';
import { mountDrawingProperties } from './drawing-properties.js';
import { mountIndicatorPicker } from './indicator-picker.js';
import { mountIndicatorSettings } from './indicator-settings.js';
import { mountLevelEditor } from './level-editor.js';
import { mountSettingsDialog } from './settings.js';
import { mountTextEditor } from './text-editor.js';
import { mountAlertEditor, mountAlertsPanel } from './alerts.js';
export { mountAlertEditor, mountAlertsPanel, type AlertEditorOptions, type AlertsPanelOptions } from './alerts.js';
export { mountSettingsDialog, type SettingsDialogOptions } from './settings.js';
export { mountIndicatorPicker, type IndicatorPickerOptions } from './indicator-picker.js';
export { mountIndicatorSettings, type IndicatorSettingsOptions, type IndicatorSettingsTab } from './indicator-settings.js';
export { mountDrawingProperties, type DrawingPropertiesOptions } from './drawing-properties.js';
export { mountDrawingCoordinates, DRAWING_COORDINATES_CSS, type DrawingCoordinatesHandle } from './drawing-coordinates.js';
export { mountLevelEditor, type LevelEditorOptions } from './level-editor.js';
export { mountTextEditor, type TextEditorOptions, type TextEditorHandle } from './text-editor.js';
export { mountContextMenu, attachContextMenu, contextMenuEntries, type ContextMenuHooks, type ContextMenuOptions, type MenuEntry, type MenuItem, type OrderRequest, } from './context-menu.js';
export type { PanelHandle } from '../form.js';
/** The mounts under the names the shell's registry knows them by. */
export declare const WIDGET_DIALOGS: {
    settings: typeof mountSettingsDialog;
    indicatorPicker: typeof mountIndicatorPicker;
    indicatorSettings: typeof mountIndicatorSettings;
    drawingProperties: typeof mountDrawingProperties;
    contextMenu: typeof mountContextMenu;
    levelEditor: typeof mountLevelEditor;
    textEditor: typeof mountTextEditor;
    alertEditor: typeof mountAlertEditor;
    alerts: typeof mountAlertsPanel;
};
/**
 * The rules the dialogs add to the widget stylesheet. Scoped under
 * `.oac-widget` and coloured only through tokens, like the shell's own; the
 * generic furniture (`.oac-dialog__*`, `.oac-btn`, the form controls) is the
 * shell's and is not restated here.
 */
export declare const DIALOG_CSS: string;
