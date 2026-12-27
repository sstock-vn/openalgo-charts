import type { DataLoadingController, DataLoadingSnapshot, DataVariant, DataVariantDimension } from '../index.js';
import { type WidgetTranslationOptions } from './localization.js';
import { type WidgetContext } from './context.js';
/**
 * A variant in words: the session and the adjustment in the host's language,
 * the currency and the unit as the provider names them. With `only`, just
 * that field, for saying which part a provider does not serve. Empty for the
 * default series.
 */
export declare function dataVariantLabel(ctx: WidgetTranslationOptions, variant: Readonly<DataVariant> | undefined, only?: DataVariantDimension): string;
export interface DataStatusHandle {
    readonly el: HTMLElement;
    update(state: DataLoadingSnapshot): void;
    destroy(): void;
}
/** Compact status furniture shares the widget palette and leaves the canvas reachable. */
export declare function mountDataStatus(ctx: WidgetContext, stage: HTMLElement, controller: DataLoadingController | null, retry: () => void): DataStatusHandle;
