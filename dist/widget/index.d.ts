/**
 * Widget tier (opt-in: "@sstock/charts/widget").
 *
 * The chart with its chrome: a top bar (symbol, intervals, chart type,
 * indicators, capture, settings, theme), the drawing rail, a status line, a
 * keymap and the dialogs, in one call. It is the one tier that ships DOM,
 * because a toolbar is DOM; the engine underneath still ships none.
 * `createChartGrid` lays several widgets out as one linked workspace.
 *
 * ```ts
 * import { createWidget } from '@sstock/charts/widget';
 *
 * const widget = createWidget('#chart', {
 *   feed, symbol: 'RELIANCE', exchange: 'NSE', interval: '5m',
 *   theme: 'dark', persist: true,
 * });
 * widget.on('symbol', ({ symbol }) => document.title = symbol);
 * ```
 *
 * Importing this module imports the draw tier, so every built-in drawing tool
 * is registered. The dialog modules register their mount functions through
 * `registerWidgetDialogs`; a shell built without them renders the buttons that
 * would open them disabled, with their state visible.
 */
export declare const WIDGET_TIER: 'widget';
export { createTimeframePreferences, customTimeframeCode } from './timeframe-preferences.js';
export type { TimeframePreferences, TimeframePreferencesOptions, TimeframeUnit } from './timeframe-preferences.js';
export { openTimeframeMenu, openCustomTimeframeDialog } from './timeframe-menu.js';
export type { TimeframeMenuOptions, TimeframeMenuContext } from './timeframe-menu.js';
export type { WidgetDialogOptions, WidgetSurfaceName } from './dialog-dismiss.js';
export type { WidgetEditingOptions } from './widget-editing.js';
export { widgetText } from './localization.js';
export type { WidgetBuiltinMessage, WidgetMessageKey, WidgetMessageValues, WidgetMessageParameters, WidgetTranslator, WidgetTranslationOptions, } from './localization.js';
export { createWidget, stripView, resolveTheme, loadWindow, DEFAULT_INTERVALS, DEFAULT_LOOKBACK_BARS, SAVE_DEBOUNCE_MS, STATE_KEY, DRAWINGS_KEY_PREFIX, WIDGET_STATE_VERSION, } from './widget.js';
export type { Widget, WidgetOptions, WidgetState, WidgetChartState, WidgetRestoreReport, WidgetEventName, WidgetWatchlistOptions, WidgetNewsOptions, } from './widget.js';
export { createChartGrid, CHART_GRID_PRESETS } from './grid.js';
export type { ChartGrid, ChartGridOptions, ChartGridCell, ChartGridLayout, ChartGridPreset, ChartGridApplyReport, ChartGridEvents, ChartGridEventName, } from './grid.js';
export { CHART_GRID_LAYOUTS } from './grid-layouts.js';
export type { ChartGridLayoutId, ChartGridUnevenLayout, ChartGridLayoutSpec, ChartGridLayoutSlot } from './grid-layouts.js';
export type { ChartGridLinkGroup } from './grid-links.js';
export { CHART_GRID_LAYOUT_NAMES } from './grid-text.js';
export type { ChartGridMessage } from './grid-text.js';
export { CHART_GRID_CSS } from './grid-styles.js';
export { createLayoutsController } from './layouts.js';
export type { LayoutsController, LayoutsControllerOptions, LayoutsState, LayoutTarget, LayoutApplyReport, LayoutAutosaveStatus } from './layouts.js';
export { openLayoutsMenu } from './layouts-widget.js';
export { widgetLayoutTarget } from './layouts-target.js';
export { applyIndicatorTemplate, saveIndicatorTemplate } from './layouts-templates.js';
export type { IndicatorTemplateApplyMode } from './layouts-templates.js';
export { mountObjectsPanel, createObjectsPanelContent, OBJECTS_PANEL_CSS } from './objects-panel.js';
export type { ObjectsPanelOptions, ObjectsPanelContent } from './objects-panel.js';
export { readDataWindow, mountDataWindow, DATA_WINDOW_CSS } from './data-window.js';
export type { DataWindowRow, DataWindowSection, DataWindowSnapshot, DataWindowOptions, DataWindowHandle } from './data-window.js';
export { mountPanelDock, sanitizePanelDockState, PANEL_DOCK_CSS } from './panel-dock.js';
export type { PanelDockId, PanelDockState, PanelDockContent, PanelDockOptions, PanelDockHandle } from './panel-dock.js';
export { mountWatchlistPanel, WATCHLIST_PANEL_CSS } from './watchlist-panel.js';
export type { WatchlistPanelOptions, WatchlistPanelHandle, WatchlistSort, WatchlistSortKey } from './watchlist-panel.js';
export { mountNewsPanel, safeNewsUrl, NEWS_PANEL_CSS } from './news-panel.js';
export type { NewsPanelOptions, NewsPanelHandle } from './news-panel.js';
export { QuoteBoard, quoteChange } from './quote-board.js';
export type { QuoteBoardOptions, QuoteBoardStatus, QuoteRow, QuoteRowStatus } from './quote-board.js';
export { NewsReader } from './news-reader.js';
export type { NewsReaderOptions, NewsSnapshot, NewsStatus } from './news-reader.js';
export { mountSymbolPicker, safeSymbolIconUrl, SYMBOL_PICKER_CSS } from './symbol-picker.js';
export type { SymbolPickerOptions, SymbolPickerHandle } from './symbol-picker.js';
export { mountQuickEntry, QUICK_ENTRY_CSS } from './quick-entry.js';
export { openSymbolSearchDialog } from './symbol-search-dialog.js';
export type { SymbolSearchDialogOptions } from './symbol-search-dialog.js';
export type { QuickEntryOptions, QuickEntryHandle } from './quick-entry.js';
export { createColorPicker, COLOR_PICKER_CSS } from './color-picker.js';
export type { ColorPickerOptions, ColorPickerHandle, ColorPickerLook } from './color-picker.js';
export type { DrawingPropertiesLayout, DrawingPropertiesTab } from './dialogs/drawing-properties-layout.js';
export { DateNavigator } from './date-navigator.js';
export type { DateNavigatorOptions, DateNavigationTarget, DateNavigationResult, DateNavigationStatus, HistoryReach } from './date-navigator.js';
export { openDateNavigation, DATE_NAVIGATION_CSS } from './date-navigation-dialog.js';
export type { DateNavigationDialogOptions } from './date-navigation-dialog.js';
export { ChartHistory } from './history.js';
export type { ChartHistoryOptions, ChartHistoryCommand, ChartHistoryStep, ChartHistoryChange, ChartHistoryError } from './history.js';
export { WidgetBus, WidgetStorage, STORAGE_PREFIX, defaultStorage, historyPress, historyReady, registerWidgetDialog, registerWidgetDialogs, unregisterWidgetDialog, widgetDialog, registeredWidgetDialogs, createOverlayStack, createTipController, TIP_DWELL_MS, esc, h, glyph, inTextField, focusable, focusables, placeBeside, placeBelow, placeTip, boxIn, } from './context.js';
export type { WidgetContext, WidgetBusEvents, BusHandler, StorageLike, DialogMount, DialogHandle, WidgetDialogName, OverlayOptions, OverlayStack, TipSpec, TipSource, TipSide, TipController, Box, Size, } from './context.js';
export type { AsyncStorageLike, WidgetStorageOptions, WidgetStorageError } from './context.js';
export { createIndexedDbWidgetStorage } from './storage.js';
export type { IndexedDbWidgetStorage, IndexedDbWidgetStorageOptions } from './storage.js';
export { Keymap, openShortcutsPanel, parseKeyCombo, eventKeyCombo, formatKeyCombo, fromChartCombo, KEYMAP_KEY } from './keymap.js';
export type { ChordStyle, WidgetKeyOptions } from './keymap.js';
export type { WidgetStartOptions } from './widget-persist.js';
export type { KeyScope, KeyEventLike, KeyAction, KeyBinding, KeyBindingOptions, KeyConflict, KeymapOptions, KeymapGroup, KeymapRow, ChartShortcutSource, KeyChordUse, KeyRebindResult, KeymapOverrides, KeymapChange, ShortcutsPanelOptions, } from './keymap.js';
export { mountRail, toolGlyph, toolName, sanitizeRailPrefs, RAIL_GROUPS, MAGNET_MODES, RAIL_PREFS_KEY } from './rail.js';
export type { RailOptions, RailHandle, RailPrefs, RailGroup, RailGroupItem, RailControl, RailToolControl, RailMetrics, RailFlyoutStyle, RailLook, RailTipOptions, } from './rail.js';
export type { RailCursorMode } from './rail-controls.js';
export { mountTopbar, chartTypeChoices, chartTypeLabel, intervalLabel, CHART_TYPE_LABELS, SEARCH_DEBOUNCE_MS } from './topbar.js';
export type { TopbarOptions, TopbarHandle, TopbarState, SymbolMatch, SymbolSearch } from './topbar.js';
export { openMenu, downloadText, captureName } from './menu.js';
export type { MenuRow, MenuOptions } from './menu.js';
export { mountStatusline, priceDigits, MIN_PRICE_DIGITS } from './statusline.js';
export type { StatuslineOptions, StatuslineHandle } from './statusline.js';
export { mountAccountSummary, ACCOUNT_SUMMARY_CSS } from './account-summary.js';
export type { AccountSummaryOptions, AccountSummaryHandle } from './account-summary.js';
export { mountToasts, TOAST_MS, TOAST_MAX, TOAST_LEAVE_MS } from './toast.js';
export type { Toaster, ToastHandle, ToastKind, ToastOptions } from './toast.js';
export { widgetTokens, applyTokens, themeMode, token, parseColor, formatColor, luminance, mix, withAlpha, contrastRatio, readableOn, TEXT_CONTRAST, TOKEN_PREFIX, WIDGET_FONT, WIDGET_MONO, RAIL_WIDTH, TOPBAR_HEIGHT, STATUSLINE_HEIGHT, } from './tokens.js';
export type { WidgetThemeName, WidgetTokens, Rgba } from './tokens.js';
export { WIDGET_CSS, WIDGET_STYLE_ID, injectWidgetStyles } from './styles.js';
export { WIDGET_COMPONENT_CSS } from './component-styles.js';
export { mountMobile } from './mobile.js';
export { mountBottombar, BOTTOMBAR_CSS, BOTTOMBAR_HEIGHT } from './bottombar.js';
export type { BottombarContext, BottombarTarget, BottombarOptions, BottombarControls, BottombarHandle, BottombarScaleToggle, BottombarScaleState, BottombarSession, } from './bottombar.js';
export type { MarketStatusReading } from './bottombar-status.js';
export { DEFAULT_RANGES, rangeWindow, rangeInterval } from './ranges.js';
export type { WidgetRange, WidgetRangeUnit, WidgetRangeWindow, RangeWindowOptions } from './ranges.js';
export type { WidgetDataStatusOptions } from './data-status.js';
export type { WidgetEmptyState } from './empty-panes.js';
export type { WidgetBottombarBehaviour, WidgetBottombarOptions, WidgetSessionCalendar } from './bottombar-shell.js';
export type { MobileMode, MobileOptions, MobileHandle } from './mobile.js';
export { mountDrawingToolbar, TOOLBAR_LINE_WIDTHS, DRAWING_TOOLBAR_CSS } from './drawing-toolbar.js';
export { DEFAULT_TOOLBAR_ITEMS, TOOLBAR_FONT_SIZES, type DrawingToolbarConfig, type DrawingToolbarItem, type DrawingToolbarMoreItem, } from './drawing-toolbar-config.js';
export type { DrawingToolbarOptions, DrawingToolbarHandle } from './drawing-toolbar.js';
export { createDrawingTemplates, DRAWING_TEMPLATES_CSS } from './drawing-templates.js';
export type { DrawingTemplates } from './drawing-templates.js';
export { mountSettingsDialog, mountIndicatorPicker, mountIndicatorSettings, mountDrawingProperties, mountDrawingCoordinates, DRAWING_COORDINATES_CSS, mountLevelEditor, mountTextEditor, mountContextMenu, attachContextMenu, contextMenuEntries, WIDGET_DIALOGS, DIALOG_CSS, mountAlertEditor, mountAlertsPanel, } from './dialogs/index.js';
export type { SettingsDialogOptions, IndicatorPickerOptions, IndicatorSettingsOptions, IndicatorSettingsTab, DrawingPropertiesOptions, DrawingCoordinatesHandle, LevelEditorOptions, TextEditorOptions, TextEditorHandle, ContextMenuHooks, ContextMenuOptions, MenuEntry, MenuItem, OrderRequest, PanelHandle, AlertEditorOptions, AlertsPanelOptions, } from './dialogs/index.js';
export { renderForm, controlsFromInputs, controlsFromFields } from './form.js';
export type { FormControl, FormKind, FormOptions, FormHandle, FormTranslationOptions } from './form.js';
export { inputConditionMet, inputStates } from './input-conditions.js';
export type { InputState } from './input-conditions.js';
export { mountIndicatorInputControls } from './indicator-input-controls.js';
export type { IndicatorInputControlsOptions, IndicatorInputControlsHandle } from './indicator-input-controls.js';
export { createAlertUi } from './alert-ui.js';
export type { AlertUi, AlertUiOptions } from './alert-ui.js';
export { EventDetailsPopup, EVENT_DETAILS_CSS } from './event-details.js';
export type { EventDetailsPopupOptions, EventDetailsLoader, EventDetailsLabels, EventDetailAction } from './event-details.js';
