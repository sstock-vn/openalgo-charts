/**
 * The fields of the drawing model as the readers of outside input know them:
 * the migration (the load path, lenient) and the clipboard (a paste, strict),
 * with the viewport and interval readers beside them. One statement of every
 * style and text key and of the guards, so a key added to `DrawingStyle` or
 * `DrawingText` is added here once and neither path drops it. Each reader
 * keeps its own policy: the clipboard's caps and its all-or-nothing gate,
 * the migration's one-field-at-a-time leniency. Pure: no registry, no chart.
 */
import type { DrawingPoint, DrawingText } from './types.js';
import { isRecord } from '../helpers/validate.js';
export { isRecord };
/** A finite number. */
export declare const isNum: (v: unknown) => v is number;
export declare const isString: (v: unknown) => v is string;
export declare const oneOf: <T extends string>(v: unknown, allowed: readonly T[]) => v is T;
/** A key that would reach Object.prototype through a spread or a dynamic assignment. */
export declare const isUnsafeKey: (key: string) => boolean;
/** The style keys by the type they hold, every string one a colour; `levels` is read on its own. */
export declare const STYLE_COLORS: readonly ['color', 'fillColor', 'legColor'];
export declare const STYLE_NUMBERS: readonly ['lineWidth', 'fillOpacity', 'accountSize', 'risk', 'midlineWidth'];
export declare const STYLE_FLAGS: readonly ['fill', 'extendLeft', 'extendRight', 'showLabels', 'showStats', 'pressure', 'showTime', 'midline'];
export declare const STYLE_ENUM_KEYS: string[];
/** Whether `v` is one of the words the style key `key` takes. */
export declare const isStyleWord: (key: string, v: unknown) => v is string;
/**
 * A text block with `value` as its content and every key `fields` holds with
 * the right type, closed to the keys {@link DrawingText} declares. `str` is
 * what a string must pass: any string on the load path, a short one in a paste.
 */
export declare function readText(value: string, fields: Record<string, unknown>, str: (v: unknown) => v is string): DrawingText;
/**
 * The 1.9.x text fields of a style bag, each under its current name.
 * `fontWeight` and `fontStyle` were enums whose only non-default value is now
 * a flag, so `'normal'` simply disappears.
 */
export declare function legacyTextFields(style: Record<string, unknown>): Record<string, unknown>;
/**
 * Anchors in data space, all or nothing: one unmappable anchor is a shape
 * that can never be drawn or hit-tested. At most `max` of them.
 */
export declare function readPoints(value: unknown, max?: number): DrawingPoint[] | null;
