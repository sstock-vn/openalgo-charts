/**
 * The per-tool settings schema: what a host may show in a drawing's settings
 * dialog, expressed as dot paths into the drawing (`style.color`,
 * `text.fontSize`, `props.foo`, `intervals.from`, `zIndex`, `space`) with a
 * control kind and a label.
 *
 * The rule the whole module exists for: a tool declares only fields its `draw`
 * actually reads. A schema is not a wish list. A host renders exactly what is
 * declared, so an entry with nothing behind it becomes a control that does
 * nothing, which is worse than no control at all.
 *
 * Pure: no DOM, no registry. The registry lookup (`drawingSettingsSchema`)
 * lives in registry.ts so this file has no import that could loop back here.
 */
import type { Drawing, DrawingSpace, SettingsField, SettingsSchema } from './types.js';
export type { FieldKind, FieldGroup, SettingsField, SettingsSchema } from './types.js';
export declare const LINE_STYLE_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
}>;
export declare const ALIGN_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
}>;
export declare const VALIGN_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
}>;
export declare const TEXT_POSITION_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
}>;
/** The two coordinate spaces, as a host offers them: follow the bars, or stay on screen. */
export declare const SPACE_OPTIONS: ReadonlyArray<{
    value: DrawingSpace;
    label: string;
}>;
/**
 * Font stacks a host can offer. Values are real CSS stacks, so a drawing's
 * `text.fontFamily` needs no translation before it reaches `ctx.font`; a host
 * may still accept any stack the user types.
 */
export declare const FONT_OPTIONS: ReadonlyArray<{
    value: string;
    label: string;
}>;
export declare const COLOR_FIELD: SettingsField;
export declare const LINE_WIDTH_FIELD: SettingsField;
export declare const LINE_STYLE_FIELD: SettingsField;
/** Colour, width and dash: what every stroked tool reads through `applyStroke`. */
export declare const LINE_FIELDS: readonly SettingsField[];
export declare const FILL_FIELDS: readonly SettingsField[];
/** The parallel channel's midline: on, its dash and width. Since 2.7.5. */
export declare const MIDLINE_FIELDS: readonly SettingsField[];
/** The fib retracement's and extension's trend leg: its dash and colour over the drawing's. Since 2.7.5. */
export declare const FIB_LEG_FIELDS: readonly SettingsField[];
/** How the fib retracement and extension read their levels: from which end, and how each label prints. Since 2.7.5. */
export declare const FIB_LABEL_FIELDS: readonly SettingsField[];
export declare const EXTEND_FIELDS: readonly SettingsField[];
/**
 * Where the drawing is anchored: to time and price, or to the screen. Declared
 * only by tools that set `viewport`, since the controller converts nothing
 * else. Writing it converts the anchors at the view on screen, so the drawing
 * keeps its place and only stops (or starts) following the bars.
 */
export declare const SPACE_FIELD: SettingsField;
/**
 * The intervals a drawing is shown on (`Drawing.intervals`), as two interval
 * codes, each end included and either one left empty for no limit. No tool
 * declares them, since the engine cannot list a host's intervals: a host that
 * offers visibility per interval adds them to a tool's schema with
 * `composeSettings`, and `applyDrawingSettings` writes the pair as the patch's
 * `intervals`, with both ends cleared meaning every interval.
 */
export declare const INTERVAL_FIELDS: readonly SettingsField[];
export declare const SHOW_LABELS_FIELD: SettingsField;
export declare const LEVEL_FIELDS: readonly SettingsField[];
/**
 * The face of any text a tool prints, including readouts it composes itself
 * (a fib level's ratio, a measure's chip, a horizontal line's price tag).
 * Tools that print nothing do not declare these.
 */
export declare const FONT_FIELDS: readonly SettingsField[];
export declare const TEXT_VALUE_FIELD: SettingsField;
/** A line's label: its text, face, and which side of the stroke it reads on. */
export declare const LINE_TEXT_FIELDS: readonly SettingsField[];
/** The full surface of the text tool: content, face, layout, plate. */
export declare const TEXT_FIELDS: readonly SettingsField[];
/**
 * A label attached to a shape: it sits inside or just above the outline, so
 * it has an alignment and a position but no plate of its own (the shape is
 * the plate) and wraps to the shape's width rather than a width of its own.
 */
export declare const SHAPE_TEXT_FIELDS: readonly SettingsField[];
/**
 * An annotation's plate (note, balloon, comment, signpost, price note): always
 * drawn, so there is no `background` toggle, only its colour and opacity, plus
 * an optional border.
 */
export declare const PLATE_TEXT_FIELDS: readonly SettingsField[];
/**
 * Build a schema from field lists and single fields. Later duplicates of a
 * path are dropped so a tool can layer a group over a shared list without
 * showing one control twice.
 */
export declare function composeSettings(parts: ReadonlyArray<readonly SettingsField[] | SettingsField>, opts?: {
    textIsContent?: boolean;
}): SettingsSchema;
/** The value at a dot path, or `undefined` when unset or the path is not one the model has. */
export declare function readDrawingSetting(d: Drawing, path: string): unknown;
/**
 * Every field of a schema read off a drawing, keyed by path. Unset fields use
 * their declared default value, or remain `undefined` when no default exists.
 */
export declare function readDrawingSettings(d: Drawing, schema: SettingsSchema): Record<string, unknown>;
/**
 * A raw control value made into what the field's kind stores, or `undefined`
 * when it cannot be. Form inputs hand back strings; a settings panel should
 * not have to know that `fontSize` is a number and `bold` a boolean.
 */
export declare function coerceSettingValue(field: SettingsField, raw: unknown): unknown;
/**
 * Turn `{ 'style.color': '#f00', 'text.value': 'Hi', zIndex: 2 }` into the
 * partial a controller's `update` accepts. Bags come back whole
 * (`style: { ...d.style, color }`), so it does not matter whether the
 * controller merges or replaces them. A value of `undefined` removes the key,
 * which is how a host offers "reset to default". The `intervals` pair comes
 * back whole as well, as the range to replace the drawing's; with neither end
 * left it is `{}`, which a controller takes as no range, every interval.
 *
 * With a `schema`, each value is coerced to its field's kind and any path the
 * schema does not declare is dropped: a host can hand over its form state as
 * is. Without one, values are written verbatim. Paths the model has no home
 * for are ignored either way.
 */
export declare function applyDrawingSettings(d: Drawing, patch: Record<string, unknown>, schema?: SettingsSchema): Partial<Drawing>;
