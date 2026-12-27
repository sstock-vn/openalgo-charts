import type { IndicatorApi } from '../../index.js';
import type { WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export type IndicatorSettingsTab = 'inputs' | 'style';
export interface IndicatorSettingsOptions {
    /**
     * The instance to edit. Without it the dialog reads `data-instance-id` off
     * the anchor (a legend row's gear), and failing that edits the chart's only
     * indicator; with several and no id it declines with a toast.
     */
    instanceId?: string;
    tab?: IndicatorSettingsTab;
    /** Runs after every write, including a revert. */
    onChange?(inst: IndicatorApi): void;
    /** Runs once when the dialog is gone; `committed` is false after Cancel or Escape. */
    onClose?(committed: boolean): void;
}
/** Which instance a mount call means; null with a reason when it cannot tell. */
export declare function resolveInstance(ctx: WidgetContext, anchor: HTMLElement | undefined, opts: IndicatorSettingsOptions): {
    inst: IndicatorApi | null;
    why: string | null;
};
/** A handle for a dialog that never opened, so a caller can `close()` it regardless. */
export declare function mountIndicatorSettings(ctx: WidgetContext, anchor?: HTMLElement, opts?: IndicatorSettingsOptions): PanelHandle;
