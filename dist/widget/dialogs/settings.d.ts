import type { ChartSettingsTab, ChartSettingsTabId, ChartSettingsValues } from '../../index.js';
import { type WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export interface SettingsDialogOptions {
    /** The tab to open on. Default: the first tab with a control in it. */
    tab?: ChartSettingsTabId;
    /**
     * Why a control, or one option of a select, cannot act in this host right
     * now, or null. A host that draws its own trade chrome knows whether there
     * is a position to recolour; the engine does not.
     */
    unavailable?(key: string, option?: string): string | null;
    /** Runs after every write, including a revert, for state a host keeps outside the schema. */
    onApply?(patch: Readonly<Partial<ChartSettingsValues>>): void;
    /** Runs once when the dialog is gone; `committed` is false after Cancel or Escape. */
    onClose?(committed: boolean): void;
}
/** The defaults of one tab as a patch: both halves and the switch of a paired colour included. */
export declare function tabDefaults(tab: ChartSettingsTab): ChartSettingsValues;
/**
 * Open the chart settings dialog, centred over the widget. `anchor` is
 * accepted for the registry's uniform signature and not used: a dialog this
 * size is not a popover.
 */
export declare function mountSettingsDialog(ctx: WidgetContext, _anchor?: HTMLElement, opts?: SettingsDialogOptions): PanelHandle;
