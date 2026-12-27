/**
 * Design tokens for the widget chrome, as CSS custom properties derived from
 * the chart theme in force.
 *
 * The engine's `ChartTheme` names a dozen colours for the canvas (background,
 * grid, axis text, the candle pair, the line colour). The rail, the top bar
 * and every dialog need perhaps thirty: panel and raised-panel greys, a soft
 * and a firm border, three text weights, an accent and its pressed tint. None
 * of those is worth a second palette a host has to keep in step with the
 * first, so every one is computed here from the theme, and switching the
 * chart's theme restyles the chrome in the same call.
 *
 * Pure: strings in, strings out. `applyTokens` is the one function that
 * touches an element, and it only writes `style.setProperty`.
 */
import type { ChartTheme } from '../index.js';
/** Every custom property carries this prefix, so a host stylesheet cannot collide with one. */
export declare const TOKEN_PREFIX = "--oac-";
export type WidgetThemeName = 'dark' | 'light';
/** Property name (with the prefix) to value. */
export type WidgetTokens = Readonly<Record<string, string>>;
export interface Rgba {
    r: number;
    g: number;
    b: number;
    a: number;
}
/**
 * Parse a CSS colour in the forms a theme uses: `#rgb`, `#rgba`, `#rrggbb`,
 * `#rrggbbaa`, `rgb()` and `rgba()`. Anything else (a named colour, `hsl()`)
 * is returned as null, and the caller falls back to a sensible neutral rather
 * than throwing: a theme with one exotic colour should still get chrome.
 */
export declare function parseColor(input: string): Rgba | null;
/** Serialise: opaque colours as `#rrggbb`, translucent ones as `rgba()`. */
export declare function formatColor(c: Rgba): string;
/**
 * Relative luminance, 0 (black) to 1 (white), on the sRGB curve. The canvas
 * helpers' arithmetic read through this module's parser, so a colour only the
 * widget can parse (space-separated `rgb()`) still gets a real reading.
 */
export declare function luminance(color: string): number;
/**
 * The WCAG contrast ratio of two colours, 1 (none) to 21 (black on white).
 * Alpha is ignored: a token is read as the colour it is painted in.
 */
export declare function contrastRatio(a: string, b: string): number;
/** The WCAG AA minimum for body-size text, which every chrome label is. */
export declare const TEXT_CONTRAST = 4.5;
/**
 * `color` as text on every one of `surfaces`: unchanged when it already reads
 * at `min` against each, else stepped toward `pole` by the least amount that
 * does. The least, so a dim role stays as dim as the rule allows and keeps
 * its place below the brighter ones. A pole that cannot reach `min` gives
 * the pole itself, the most any colour could do on those surfaces.
 */
export declare function readableOn(color: string, surfaces: readonly string[], pole: string, min?: number): string;
/** Which of the two modes a theme is, judged from its background. */
export declare function themeMode(theme: Pick<ChartTheme, 'background'>): WidgetThemeName;
/** Linear blend of `a` toward `b` by `t` (0 keeps `a`, 1 gives `b`). Alpha blends too. */
export declare function mix(a: string, b: string, t: number): string;
/**
 * The colour with its alpha replaced, written as a token value: `#rrggbb` when
 * opaque, otherwise `rgba()` with the alpha clamped and rounded. Deliberately
 * not the base package's `withAlpha`, which feeds canvas and always writes
 * `rgba()` with the alpha as given; callers of each rely on its output.
 */
export declare function withAlpha(color: string, alpha: number): string;
/** The system UI stack every piece of chrome sets in text. */
export declare const WIDGET_FONT = "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif";
export declare const WIDGET_MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
/** Layout measurements, in CSS pixels, shared by the stylesheet and the placement maths. */
export declare const RAIL_WIDTH = 42;
export declare const TOPBAR_HEIGHT = 40;
export declare const STATUSLINE_HEIGHT = 24;
/**
 * Compute the token set for a theme.
 *
 * Every grey is the background stepped toward the opposite pole (white on a
 * dark theme, near-black on a light one), so a host theme with a blue-black
 * background gets blue-black panels rather than a neutral grey pasted onto
 * it. The accent is the theme's line colour, the up and down pair are the
 * candle colours, and text comes from the axis text colour lifted for
 * legibility: the axis is deliberately muted on the canvas, and a panel label
 * at that weight reads as disabled.
 */
export declare function widgetTokens(theme: ChartTheme, mode?: WidgetThemeName): WidgetTokens;
/** Write a token set onto an element as inline custom properties. */
export declare function applyTokens(el: HTMLElement, tokens: WidgetTokens): void;
/** `var(--oac-name)`, for code that builds inline style values from a token. */
export declare const token: (name: string) => string;
