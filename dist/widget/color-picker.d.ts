import type { WidgetContext } from './context.js';
import { type WidgetTranslationOptions } from './localization.js';
/**
 * How every colour picker of a widget looks (`WidgetOptions.colorPicker`).
 * Since 2.7.5.
 */
export interface ColorPickerLook {
    /** The swatches, in order. Default the built-in ten. */
    palette?: readonly string[] | undefined;
    /** Swatches per row (default 5); past five they shrink to fit. */
    columns?: number | undefined;
    /**
     * `'auto'` (default) shows the opacity slider only for a colour that
     * already carries alpha; `'always'` shows it for every colour, and a hex
     * colour given an opacity under 100% is written as rgba.
     */
    opacity?: 'auto' | 'always' | undefined;
    /**
     * The way to a colour outside the palette: `'native'` (default) a full
     * width button that opens the system picker, `'add'` a plus swatch after
     * the palette that does the same, `false` none.
     */
    custom?: 'native' | 'add' | false | undefined;
    /** Ring the swatch of the current colour. Default false. */
    markCurrent?: boolean | undefined;
}
/** Give every picker the widget at `ctx` opens the look `look` (`WidgetOptions.colorPicker`). */
export declare function setColorPickerLook(ctx: {
    readonly chart: object;
}, look: ColorPickerLook | undefined): void;
/** The look for pickers opened from `ctx`: empty when the widget set none. */
export declare function colorPickerLook(ctx: {
    readonly chart: object;
}): ColorPickerLook;
export interface ColorPickerOptions extends WidgetTranslationOptions, ColorPickerLook {
    id: string;
    label: string;
    value: unknown;
    disabledReason?: string | null;
    live?: boolean | undefined;
    /** Use the host's overlay stack to escape scrolling ancestors and share focus/Escape ownership. */
    openOverlay?: WidgetContext['openOverlay'] | undefined;
    onChange(value: string): void;
}
export interface ColorPickerHandle {
    el: HTMLElement;
    input: HTMLInputElement;
    trigger: HTMLButtonElement;
    read(): unknown;
    write(value: unknown): void;
    destroy(): void;
}
/** A compact colour swatch with an optional alpha channel retained in its original format. */
export declare function createColorPicker(doc: Document, options: ColorPickerOptions): ColorPickerHandle;
/** Include this string beside the widget stylesheet to support strict style CSP. */
export declare const COLOR_PICKER_CSS = "\n.oac-widget .oac-color { position: relative; display: inline-flex; width: 27px; height: 27px; flex: 0 0 27px; }\n.oac-widget .oac-color > .oac-swatch-input { position: absolute; inset: 0; width: 27px; height: 27px; padding: 0; opacity: 0; pointer-events: none; }\n.oac-widget .oac-color__trigger { position: absolute; inset: 0; width: 27px; height: 27px; border: 1px solid var(--oac-bd); border-radius: 5px; background: transparent; cursor: pointer; }\n.oac-widget .oac-color__trigger:focus-visible { outline: 2px solid var(--oac-ring); outline-offset: 2px; }\n.oac-widget .oac-color__trigger:disabled { cursor: not-allowed; opacity: .5; }\n.oac-widget .oac-color__popover { position: absolute; z-index: 80; top: 30px; right: 0; width: 188px; padding: 9px; border: 1px solid var(--oac-bd); border-radius: 7px; background: var(--oac-elev); color: var(--oac-tx); box-shadow: var(--oac-shadow); }\n.oac-widget .oac-color__popover--above { top: auto; bottom: 30px; }\n.oac-widget .oac-color__popover.oac-pop { right: auto; bottom: auto; min-width: 0; max-width: calc(100% - 16px); max-height: calc(100% - 16px); overflow: auto; }\n.oac-widget .oac-color__popover[hidden], .oac-widget .oac-color__recent[hidden] { display: none; }\n.oac-widget .oac-color__palette, .oac-widget .oac-color__recent { display: grid; grid-template-columns: repeat(var(--oac-color-cols, 5), 1fr); gap: 5px; margin-bottom: 7px; }\n.oac-widget .oac-color__popover--fit { width: max-content; }\n.oac-widget .oac-color__choice { width: var(--oac-color-swatch, 28px); height: var(--oac-color-swatch, 28px); padding: 0; border: 1px solid var(--oac-bd); border-radius: 5px; background: transparent; overflow: hidden; cursor: pointer; }\n.oac-widget .oac-color__choice.is-current { outline: 2px solid var(--oac-ring); outline-offset: 1px; }\n.oac-widget .oac-color__add { display: inline-flex; align-items: center; justify-content: center; color: inherit; font-size: 14px; line-height: 1; }\n.oac-widget .oac-color__custom { width: 100%; padding: 5px; border: 1px solid var(--oac-bd); border-radius: 4px; background: transparent; color: inherit; cursor: pointer; }\n.oac-widget .oac-color__opacity { display: flex; align-items: center; gap: 5px; margin-top: 7px; font-size: 11px; }\n.oac-widget .oac-color__range { min-width: 0; flex: 1; }\n.oac-widget .oac-color__percent { min-width: 30px; text-align: right; }\n";
