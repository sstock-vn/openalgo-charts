import type { IndicatorApi, IndicatorInput, IndicatorSettings } from '../index.js';
import type { WidgetContext } from './context.js';
export interface IndicatorInputControlsOptions {
    instance: IndicatorApi;
    inputs: readonly IndicatorInput[];
    panel: HTMLElement;
    field(key: string): HTMLInputElement | HTMLTextAreaElement | null;
    /** Commit one atomic patch. False keeps the existing settings and draft. */
    onPatch(patch: IndicatorSettings): boolean;
    /** A reference host can suspend its own modal instead of the widget stack. */
    suspend?(): () => void;
    current?(): boolean;
}
export interface IndicatorInputControlsHandle {
    cancelPick(): void;
    refresh(): void;
    destroy(): void;
}
/**
 * Host actions for typed fields. Values remain ordinary settings scalars.
 * Call `refresh` after the form re-reads its conditions, so an action follows
 * its field in and out of play.
 */
export declare function mountIndicatorInputControls(ctx: WidgetContext, options: IndicatorInputControlsOptions): IndicatorInputControlsHandle;
