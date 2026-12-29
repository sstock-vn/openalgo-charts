import type { IndicatorApi, IndicatorDescriptor } from '../../index.js';
import type { WorkspaceStore } from '../../workspace/index.js';
import type { WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
/** The templates list, fetched when it first opens. Internal. */
export declare const templatesPart: import("../lazy.js").LazyPart<typeof import("../layouts-templates-menu.js")>;
export interface IndicatorPickerOptions {
    /** Runs after each instance is added, with its handle. */
    onAdd?(inst: IndicatorApi): void;
    /** Close the picker after the first add. Default false. */
    closeOnAdd?: boolean;
    /**
     * Where saved indicator templates live. Default: the store the widget was
     * given (`WidgetOptions.workspaces`); null offers none. A store without
     * `planIndicatorTemplateState` offers none either. Since 2.5.10.
     */
    templates?: WorkspaceStore | null;
}
/** Descriptors matching `query` (name, id or category, case-insensitive), sorted by name. */
export declare function filterIndicators(all: readonly IndicatorDescriptor[], query: string): IndicatorDescriptor[];
/** Descriptors grouped by category, categories in alphabetical order, `Other` for the unfiled. */
export declare function groupIndicators(list: readonly IndicatorDescriptor[]): Array<[string, IndicatorDescriptor[]]>;
/**
 * Open the picker below `anchor` (the toolbar's Indicators button), or centred
 * when there is none.
 */
export declare function mountIndicatorPicker(ctx: WidgetContext, anchor?: HTMLElement, opts?: IndicatorPickerOptions): PanelHandle;
/** Include beside the dialog stylesheet in the widget's static CSP stylesheet. */
export declare const INDICATOR_PICKER_CSS = "\n.oac-widget .oac-pick .oac-dialog__body { display: flex; flex-direction: column; overflow: hidden; }\n.oac-widget .oac-pick__findwrap { flex: none; }\n.oac-widget .oac-pick__running-head { flex: none; padding: 1px 6px 3px; }\n.oac-widget .oac-pick__running { display: grid; align-content: start; gap: 1px; flex: 0 1 auto; min-height: 31px; max-height: 132px; }\n.oac-widget .oac-pick__list { flex: 1 1 auto; max-height: 300px; margin-top: 8px; padding-top: 4px; border-top: 1px solid var(--oac-bd); }\n.oac-widget .oac-pick__list, .oac-widget .oac-pick__running { overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--oac-sb-thumb) var(--oac-panel); }\n.oac-widget .oac-pick :is(.oac-pick__list, .oac-pick__running)::-webkit-scrollbar { width: 6px; }\n.oac-widget .oac-pick :is(.oac-pick__list, .oac-pick__running)::-webkit-scrollbar-track { background: var(--oac-panel); }\n.oac-widget .oac-pick :is(.oac-pick__list, .oac-pick__running)::-webkit-scrollbar-thumb { background: var(--oac-sb-thumb); border-radius: 3px; }\n.oac-widget .oac-pick :is(.oac-pick__list, .oac-pick__running)::-webkit-scrollbar-thumb:hover { background: var(--oac-sb-thumb-hover); }\n.oac-widget .oac-pick__running-row { display: flex; align-items: center; gap: 7px; min-height: 29px; padding: 2px 6px; }\n.oac-widget .oac-pick__running-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.oac-widget .oac-pick__running-number { min-width: 16px; color: var(--oac-mut); font-size: 11px; text-align: right; }\n.oac-widget .oac-pick__running-row .oac-pick__remove { height: 23px; min-height: 23px; padding: 2px 6px; }\n";
