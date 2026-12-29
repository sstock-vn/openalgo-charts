/**
 * The drawing-tool registry. Same philosophy as the chart-type and indicator
 * registries: a tool is a descriptor, the layer just runs it, and
 * `registerDrawingTool` makes a custom one first-class. The built-ins are
 * listed and registered in tools.ts; everything that only needs to look a
 * tool up imports this module, not the catalogue.
 */
import type { DrawingTool } from './types.js';
import { type SettingsSchema } from './schema.js';
export declare function registerDrawingTool(tool: DrawingTool): void;
export declare function getDrawingTool(id: string): DrawingTool;
export declare function hasDrawingTool(id: string): boolean;
/** Whether a drawing's tool paints in every pane (`DrawingTool.spansPanes`). */
export declare function spansPanes(d: {
    tool: string;
}): boolean;
/** Whether a registered tool can be anchored to the viewport (`DrawingTool.viewport`). */
export declare function viewportDrawingTool(id: string): boolean;
export declare function registeredDrawingTools(): DrawingTool[];
/** Keyboard event fields a shortcut is matched against. */
export interface ShortcutEvent {
    key: string;
    /** The physical key (`KeyT`): under Alt it names the letter when `key` is not one, as macOS Option types a symbol. Since 2.5.10. */
    code?: string;
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
}
/**
 * The id of the tool whose `shortcut` matches this key event, or `null`.
 *
 * Pure, so a host can bind one `keydown` listener and decide for itself when
 * shortcuts apply. The library installs no listener, because only the host
 * knows whether the chart has focus, a dialog is open, or the user is typing.
 *
 * Modifiers must match exactly: `Alt+T` will not fire for `Ctrl+Alt+T`, so a
 * tool shortcut cannot shadow a browser or host chord. `metaKey` (Cmd) is
 * treated as Ctrl, which is what a Mac user expects.
 */
export declare function matchDrawingShortcut(e: ShortcutEvent): string | null;
/**
 * Every registered tool that has a shortcut, as `id -> shortcut`. Built as
 * entries, so an id such as `__proto__` is a key like any other rather than an
 * assignment to the object's prototype.
 */
export declare function drawingShortcuts(): Record<string, string>;
/** Colour, width and dash: the least any tool drawn through `applyStroke` honours. */
export declare const LINE_SETTINGS: SettingsSchema;
/**
 * The settings a host may show for a tool: the tool's own declaration, else
 * the line fields, which every stroked custom tool reads. This is a registry
 * lookup, which is why it lives here and not in schema.ts: that module stays
 * free of any import that could loop back into this one.
 */
export declare function drawingSettingsSchema(toolId: string): SettingsSchema;
