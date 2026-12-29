import type { ChartApplyOptions, ChartWatermarkOptions, ExportSvgOptions } from './chart-types.js';
import type { Chart } from './chart.js';
import { type LogoWatermarkOptions } from '../primitives/watermark.js';
/**
 * The slice of the chart the branding, the background text, the option batch
 * and the exports read, write and drive. The chart itself is the host: each
 * member carries the name and the type of the chart's own, so the moved code
 * reads as it did in chart.ts, and a member the chart renames or retypes fails
 * to compile here. The writable fields are the chart's own, assigned here.
 */
export interface AppearanceHost {
    readonly _panes: Chart['_panes'];
    readonly _doc: Chart['_doc'];
    readonly _theme: Chart['_theme'];
    readonly _dataContext: Chart['_dataContext'];
    _width: Chart['_width'];
    _height: Chart['_height'];
    _layoutRatio: Chart['_layoutRatio'];
    _branding: Chart['_branding'];
    _crosshairMode: Chart['_crosshairMode'];
    _crosshairSnapToBar: Chart['_crosshairSnapToBar'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _layout: Chart['_layout'];
    readonly _studies: Chart['_studies'];
    _pixelRatio: Chart['_pixelRatio'];
    _paneLayout: Chart['_paneLayout'];
    _renderContext: Chart['_renderContext'];
    _withinLayoutChange: Chart['_withinLayoutChange'];
    _layoutChanged: Chart['_layoutChanged'];
    brandingOptions: Chart['brandingOptions'];
    addPrimitive: Chart['addPrimitive'];
    removePrimitive: Chart['removePrimitive'];
    setTheme: Chart['setTheme'];
    setGridOptions: Chart['setGridOptions'];
    setCanvasOptions: Chart['setCanvasOptions'];
    setStatusLineOptions: Chart['setStatusLineOptions'];
    setLegendIconSize: Chart['setLegendIconSize'];
    setPriceScaleOptions: Chart['setPriceScaleOptions'];
    setPriceFormatter: Chart['setPriceFormatter'];
    setTimeFormatter: Chart['setTimeFormatter'];
    setTimezone: Chart['setTimezone'];
    invalidate: Chart['invalidate'];
    _emit: Chart['_emit'];
}
export declare class ChartAppearance {
    private readonly _host;
    _brandingOptions: false | LogoWatermarkOptions;
    private _watermark;
    _watermarkOptions: ChartWatermarkOptions;
    constructor(host: AppearanceHost);
    setBranding(options: boolean | LogoWatermarkOptions): void;
    setWatermarkOptions(options: boolean | ChartWatermarkOptions): void;
    _syncWatermark(): void;
    takeScreenshot(): HTMLCanvasElement;
    exportSVG(options: ExportSvgOptions): string;
    applyOptions(opts: ChartApplyOptions): void;
}
