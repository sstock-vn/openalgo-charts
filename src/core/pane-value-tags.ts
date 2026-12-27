/**
 * What each series writes on its price axis after it paints: the instrument's
 * last price (its line and its tag) and every other series' value.
 */
import type { Bar } from '../model/bar';
import { isInvisible } from '../render/pill';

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
function pushTag<S>(s: TagSeries<S>, bar: Bar, valueTags: ValueTag<S>[], fallback?: { up: string; down: string }): void {
  const up = bar.close >= bar.open;
  const color = seriesTagColor(s.style, up) ?? (fallback === undefined ? undefined : up ? fallback.up : fallback.down);
  if (s.style.lastValueVisible !== false && color !== undefined && !isInvisible(color) && Number.isFinite(bar.close)) {
    valueTags.push({ price: bar.close, color, scaleId: s.scaleId });
  }
}

/**
 * The tags one series contributes, and the instrument's last-price entry when
 * it is the instrument (else null). `onScreen` is the last bar on screen when
 * the scales read values there (`scales.valuesAt: 'visible'`): every other
 * series then tags that bar, coloured by it, as a reader scrolled back into
 * history reads the axis; the instrument keeps its line and tag at the latest
 * price and tags the bar on screen beside them, in the last-price colours
 * (`colors`) when its style names none, as its own tag does.
 */
export function seriesValueTags<S>(
  s: TagSeries<S>,
  instrument: boolean,
  latest: { bar: Bar } | null,
  onScreen: Bar | undefined,
  valueTags: ValueTag<S>[],
  colors: { up: string; down: string },
): LastPriceEntry | null {
  if (latest === null) return null;
  const shown = onScreen ?? latest.bar;
  if (!instrument) {
    pushTag(s, shown, valueTags);
    return null;
  }
  if (shown.time !== latest.bar.time) pushTag(s, shown, valueTags, colors);
  const color = seriesTagColor(s.style, latest.bar.close >= latest.bar.open);
  return {
    close: latest.bar.close,
    up: latest.bar.close >= latest.bar.open,
    showLine: s.style.priceLineVisible !== false,
    showTag: s.style.lastValueVisible !== false && (color === undefined || !isInvisible(color)),
  };
}
