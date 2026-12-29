import { type AlertController, type Chart, type ChartTheme } from '../index.js';
import type { DrawingController } from '../draw/index.js';
import { type WidgetContext } from './context.js';
import { type AlertEditorOptions } from './dialogs/alerts.js';
import { type WidgetThemeName } from './tokens.js';
import type { WidgetTranslationOptions } from './localization.js';
export interface AlertUiOptions extends WidgetTranslationOptions {
    chart: Chart;
    draw: DrawingController;
    alerts: AlertController;
    theme?: WidgetThemeName;
    chartTheme?: ChartTheme;
    locale?: string;
    styleNonce?: string;
    /** Suspend host keyboard shortcuts while any alert dialog is open. */
    onOpenChange?(open: boolean): void;
}
export interface AlertUi {
    readonly root: HTMLElement;
    /** Shared theme, overlays and controls for a custom host. Owned by this UI's lifetime. */
    readonly context: WidgetContext;
    openList(anchor?: HTMLElement): boolean;
    openEditor(options?: AlertEditorOptions): boolean;
    isOpen(): boolean;
    close(): void;
    setTheme(name: WidgetThemeName, theme?: ChartTheme): void;
    /** Releases UI only. The host still owns its chart and controllers. */
    destroy(): void;
}
/** Mount shared alert dialogs over a custom host's positioned chart container. */
export declare function createAlertUi(container: HTMLElement, options: AlertUiOptions): AlertUi;
