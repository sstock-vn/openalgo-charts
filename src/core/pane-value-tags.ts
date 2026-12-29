/**
 * What each series writes on its price axis after it paints: the instrument's
 * last price (its line and its tag) and every other series' value.
 */
import type { Bar } from '../model/bar';
import { isInvisible, withAlpha } from '../render/pill';

/**
 * The fields of a series' style a tag reads. Spelled out here rather than
 * imported, so this module stays a leaf: the style and scale modules reach
 * back into the pane that imports it.
 */
interface TagStyle {
  color?: unknown;
  upColor?: unknown;
  downColor?: unknown;
  closeColor?: unknown;
  lastValueVisible?: boolean;
  tagName?: string;
  priceLineVisible?: boolean;
}
interface TagSeries<S> {
  style: TagStyle;
  scaleId: S;
}

/** The instrument's last bar, for the last-price line and its axis tag. */
export interface LastPriceEntry {
  close: number;
  up: boolean;
  showLine: boolean;
  showTag: boolean;
}

/** Another series' last value, tagged on the strip its scale is drawn in. */
export interface ValueTag<S = string> {
  price: number;
  color: string;
  scaleId: S;
  /** Whose value it is (`SeriesStyle.tagName`). */
  name: string | undefined;
  /** Whether it is the series' latest value, rather than the one of an earlier bar on screen. */
  latest: boolean;
}

/** How value tags other than the last price behave (`AxisChromeOptions.valueTags`). */
export interface ValueTagOptions {
  /**
   * Move tags whose values meet apart, so each study keeps its reading on the
   * axis, a little off its value where it has to be. Default false: the later
   * one is dropped. The last-price tag never moves.
   */
  stack?: boolean;
  /** Outline a tag whose value is not the latest (`scales.valuesAt: 'visible'`, scrolled back). Default false: filled. */
  outlinePast?: boolean;
  /** Name the instrument's symbol beside its last-price tag. Default false. Another series names its own (`tagName`). */
  symbol?: boolean;
  /** Colour a tag as its bar is painted (`Bar.color`, else its direction's colour). Default false: the series' colour. */
  pointColor?: boolean;
}

/**
 * The one colour that stands for a series, for a tag that is too small to carry
 * more than one. Line-family series say it outright; a candle or bar family says
 * it per direction, so the current bar picks the side.
 *
 * Undefined means the series has no colour of its own to borrow, and no tag is
 * worth inventing one for.
 */
function seriesTagColor(style: TagStyle, up: boolean): string | undefined {
  if (typeof style.color === 'string') return style.color;
  const directional = up ? style.upColor : style.downColor;
  if (typeof directional === 'string') return directional;
  if (typeof style.closeColor === 'string') return style.closeColor;
  return undefined;
}

/**
 * Push `bar`'s value tag for a series, unless its tag is off or its colour
 * says there is nothing to show. A plot that is currently `na` writes NaN
 * rather than dropping the point, and a tag for it would either be blank or,
 * worse, the stale value from whenever the line last had one. A flipped
 * Supertrend's dormant half shows no tag, which is the honest answer.
 */
function pushTag<S>(
  s: TagSeries<S>,
  bar: Bar,
  latest: boolean,
  valueTags: ValueTag<S>[],
  pointColor: boolean,
  fallback?: { up: string; down: string },
): void {
  const up = bar.close >= bar.open;
  const own = pointColor ? bar.color : undefined;
  const painted = pointColor ? (up ? s.style.upColor : s.style.downColor) : undefined;
  const color =
    own ??
    (typeof painted === 'string' ? painted : seriesTagColor(s.style, up)) ??
    (fallback === undefined ? undefined : up ? fallback.up : fallback.down);
  if (s.style.lastValueVisible !== false && color !== undefined && !isInvisible(color) && Number.isFinite(bar.close)) {
    // A bar may be painted see-through; a tag has the axis's own labels under it.
    valueTags.push({ price: bar.close, color: own === undefined ? color : withAlpha(own, 1), scaleId: s.scaleId, name: s.style.tagName, latest });
  }
}

/**
 * The bar the tags read under `scales.valuesAt: 'visible'`: the last one whose
 * middle is on the plot. The items a frame draws go one past each edge, so a
 * line runs off the plot rather than stopping short of it.
 */
export function lastOnScreen(items: readonly { readonly x: number; readonly bar: Bar }[], plotWidth: number): Bar | undefined {
  for (let i = items.length - 1; i >= 0; i--) if (items[i]!.x <= plotWidth + 0.5) return items[i]!.bar;
  return undefined;
}

/**
 * The tags one series contributes, and the instrument's last-price entry when
 * it is the instrument (else null). `onScreen` is the last bar on screen when
 * the scales read values there (`scales.valuesAt: 'visible'`): every other
 * series then tags that bar, coloured by it, as a reader scrolled back into
 * history reads the axis; the instrument keeps its line and tag at the latest
 * price and tags the bar on screen beside them. `colors` stand in where a
 * style names none: the last-price ones, given for a pane's main series only. `pointColor` tags
 * a series in the colour of the bar read, where the bar carries one.
 */
export function seriesValueTags<S>(
  s: TagSeries<S>,
  instrument: boolean,
  latest: { bar: Bar } | null,
  onScreen: Bar | undefined,
  valueTags: ValueTag<S>[],
  colors: { up: string; down: string } | undefined,
  pointColor = false,
): LastPriceEntry | null {
  if (latest === null) return null;
  const shown = onScreen ?? latest.bar;
  if (!instrument) {
    pushTag(s, shown, shown.time === latest.bar.time, valueTags, pointColor, colors);
    return null;
  }
  if (shown.time !== latest.bar.time) pushTag(s, shown, false, valueTags, pointColor, colors);
  const color = seriesTagColor(s.style, latest.bar.close >= latest.bar.open);
  return {
    close: latest.bar.close,
    up: latest.bar.close >= latest.bar.open,
    showLine: s.style.priceLineVisible !== false,
    showTag: s.style.lastValueVisible !== false && (color === undefined || !isInvisible(color)),
  };
}
