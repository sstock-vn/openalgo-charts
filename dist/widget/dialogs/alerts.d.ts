import { type AlertSource } from '../../index.js';
import type { WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export interface AlertEditorOptions {
    /** Edit this record; omit to create a new alert. */
    alertId?: string;
    /** Seed a draft from a plot, clicked price or drawing anchor. */
    source?: AlertSource;
    onClose?(): void;
}
export interface AlertsPanelOptions {
    onClose?(): void;
}
/** Draft edits never arm an alert until Save. Closing always discards the draft. */
export declare function mountAlertEditor(ctx: WidgetContext, anchor?: HTMLElement, opts?: AlertEditorOptions): PanelHandle;
/** All lifecycle states remain visible until explicitly deleted. */
export declare function mountAlertsPanel(ctx: WidgetContext, anchor?: HTMLElement, opts?: AlertsPanelOptions): PanelHandle;
