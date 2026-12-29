/**
 * Glyphs for the drawing tools and for host chrome, as path data.
 *
 * The engine ships no DOM, and this does not change that: an icon here is a
 * string of SVG path commands, not an element. The host still builds its own
 * toolbar, flyouts and rail; what it no longer has to do is draw every glyph
 * before it can show them. `icon-svg.ts` turns these into markup strings for a
 * host that wants the convenience; this file is the single source both of them
 * and every other surface read from.
 *
 * That was the real cost of leaving them out. Every adopter drew their own set,
 * each drifted on stroke weight, grid and visual density independently, and the
 * result read as sixty icons rather than as one set, however carefully any
 * single glyph was made. A shipped set is worth more than a better glyph.
 *
 * # Two tiers, one line
 *
 * Tool glyphs live on a 24-unit grid and are shown at 20px in the rail. Host
 * chrome (undo, close, the settings tab rail) is shown at 16px beside them on
 * a registry of its own, drawn on a 16-unit grid, because a 24-grid glyph
 * scaled to 16 loses its detail. Each tier's stroke is set so that it lands
 * on the same line on screen at its display size: 1.6 units at 20px and 1.3
 * units at 16px are both about 1.3px, so a lock under the tools reads as part
 * of the same set, only smaller.
 *
 * Through 2.6.2 both tiers drew a 2-unit stroke at their grid size (24px and
 * 16px), which put every edge on a pixel boundary. Crisp, but a line half
 * again as wide on tool glyphs a fifth larger is nearly twice the ink, and a
 * rail of them read as heavy beside the chart it frames: on screen, weight is
 * noticed long before edge sharpness.
 * Earlier still the chrome stroke was 1.5 at 16px, the lightest of the three,
 * and the tool rail beside it the heaviest; one line across both is the rule
 * that survived every revision.
 *
 * # The grid
 *
 * Every glyph is authored to the same constraints, and `tests/draw-icons.test.ts`
 * enforces all of them mechanically, because a set of this size cannot be kept
 * consistent by review:
 *
 *  - **One viewBox per tier.** 24 by 24 for tools, 16 by 16 for chrome, so a
 *    host sets the size once per surface.
 *  - **A margin all round.** Live area 2 to 22 on the tool grid, 2 to 14 on the
 *    chrome grid, so the ink stops short of the box. Without it, glyphs that
 *    happen to reach the edge look larger than their neighbours and the rail
 *    reads as ragged.
 *  - **Whole units for chrome, half units for tools.** Parallel strokes keep
 *    an even gap and a family of glyphs shares its anchor points, so siblings
 *    line up in a list. A 16px box has room for whole units and no more. The
 *    tool glyphs are authored on half units, and a stroke cut back to the
 *    edge of an anchor lands wherever its angle puts it, to two decimals.
 *    Through 2.6.9 the tools sat on whole units too, a rule made for a
 *    2-unit line shown at 24px, where a unit was a device pixel. At 20px a
 *    unit is five sixths of a pixel and nothing lands on one, so the rule
 *    bought no sharpness and cost every glyph its proportions: no corner
 *    could be rounded, no line could stop short of a mark, and every slope
 *    was one of a handful.
 *  - **One stroke weight.** Different weights across identically sized boxes
 *    is the single most visible tell of a set assembled rather than drawn.
 *  - **An anchor is an open ring, and a line stops at it.** A tool glyph is
 *    its drawing as the chart shows it selected, in miniature: the layer
 *    paints each point the user placed as a hollow handle, so the glyph
 *    draws each as a ring of radius 2 and ends its strokes on the ring's
 *    edge. The rings carry the reading: two at the ends are a segment, one
 *    at the start is a ray, two inside a line that runs on are an extended
 *    line, and one at each pivot is a pattern, a size smaller there so five
 *    of them fit. Through 2.6.9 an anchor was a dot of radius 1 with the line run
 *    into it, which at 20px was a blot three pixels across on the end of a
 *    stroke: too small to read as a point, and the same ink as the line.
 *  - **Corners are rounded.** A box, a bubble or a tag turns its corners on
 *    a radius of 1.5 to 2, so a frame reads as a drawn object and not as a
 *    table cell. The round join alone gave a radius of half the line.
 *  - **The whole glyph in its path.** The marks that tell siblings apart (a
 *    segment ends in two rings, a ray starts at one, a path ends in a head)
 *    are drawn in the path itself, so a host that renders the path data and
 *    nothing else still gets every one of them. An accent registry repeats
 *    the few marks meant solid (a magnet's poles) for a fill on top, which
 *    adds weight, never identity.
 *
 * # Rendering
 *
 * Tool glyphs are drawn for 20px and chrome glyphs for 16px, which is what
 * `iconSvg` and `chromeIconSvg` default to. A host that shows a glyph larger
 * scales the line with it; one that wants the same line at another size sets
 * the stroke to keep it near 1.3px.
 */
/** The viewBox every glyph is authored in. */
export declare const ICON_VIEWBOX = "0 0 24 24";
/**
 * The CSS pixel size a tool glyph is drawn for: the rail, a flyout row and
 * `iconSvg` by default.
 */
export declare const ICON_SIZE = 20;
/**
 * Stroke width in viewBox units: about 1.3px at `ICON_SIZE`. Paths carry no
 * presentation attributes, so a host that wants another weight overrides this
 * once rather than editing glyphs.
 */
export declare const ICON_STROKE = 1.6;
/**
 * The attribute bag a tier hands its host. Structural, so the markup builders
 * in `icon-svg.ts` take either tier's bag through one signature.
 */
export interface IconAttrs {
    readonly viewBox: string;
    readonly fill: 'none';
    readonly stroke: 'currentColor';
    readonly strokeWidth: number;
    readonly strokeLinecap: 'round';
    readonly strokeLinejoin: 'round';
}
/** Attributes a host should apply to the `<svg>`, so every set matches. */
export declare const ICON_ATTRS: {
    readonly viewBox: "0 0 24 24";
    readonly fill: 'none';
    readonly stroke: 'currentColor';
    readonly strokeWidth: 1.6;
    readonly strokeLinecap: 'round';
    readonly strokeLinejoin: 'round';
};
/**
 * Path data by tool id, plus a few keys a host toolbar needs that are not
 * themselves tools (`cursor`, the group headers).
 *
 * Values are the `d` attribute of one `<path>`. Multiple subpaths are joined
 * into the same string rather than split across elements, so a host renders one
 * node per glyph, and that node is the whole glyph: its rings and heads are in
 * the string. `DRAWING_TOOL_ACCENTS` repeats the marks a host may also fill.
 */
export declare const DRAWING_TOOL_ICONS: Readonly<Record<string, string>>;
/**
 * The fills of the tool glyphs' solid marks, by tool id. Optional: an anchor
 * is an open ring and takes no fill, so nearly every glyph has none.
 *
 * Every mark here is also drawn, as an outline, in the glyph's own path, so a
 * host that renders only `DRAWING_TOOL_ICONS` still shows each one. This adds
 * the fill: a second `<path>` painted in `currentColor` with no stroke of its
 * own, after the glyph's path. The markup builders in `icon-svg.ts` add it; a
 * host wrapping the path data itself adds
 * `<path d="..." fill="currentColor" stroke="none"/>` for the same result.
 */
export declare const DRAWING_TOOL_ACCENTS: Readonly<Record<string, string>>;
/**
 * The glyph for a tool, or `undefined` when it has none.
 *
 * Undefined rather than a placeholder: a host that renders an empty box has a
 * visible gap to fix, while one handed a question mark ships it.
 */
export declare function drawingToolIcon(toolId: string): string | undefined;
/** The filled accent for a tool glyph, or `undefined` when it has none. */
export declare function drawingToolAccent(toolId: string): string | undefined;
/** Every id this set covers, for a host building a palette from it. */
export declare function drawingToolIconIds(): string[];
/** The viewBox every chrome glyph is authored in. */
export declare const CHROME_ICON_VIEWBOX = "0 0 16 16";
/** The CSS pixel size a chrome glyph is drawn for, and `chromeIconSvg`'s default. */
export declare const CHROME_ICON_SIZE = 16;
/**
 * Chrome stroke width in viewBox units: about 1.3px at `CHROME_ICON_SIZE`, the
 * line the tool tier draws at its own size, so the two rails read as one set.
 */
export declare const CHROME_ICON_STROKE = 1.3;
/** Attributes a host should apply to the `<svg>` around a chrome glyph. */
export declare const CHROME_ICON_ATTRS: {
    readonly viewBox: "0 0 16 16";
    readonly fill: 'none';
    readonly stroke: 'currentColor';
    readonly strokeWidth: 1.3;
    readonly strokeLinecap: 'round';
    readonly strokeLinejoin: 'round';
};
/**
 * Path data for host chrome: the buttons around the chart rather than the
 * tools in it. Same rules as the tool tier (the whole glyph in one path, its
 * marks included; no presentation attributes; integer coordinates) on the 16
 * grid with a 2..14 live area.
 *
 * The set was drawn for a 2px line, where a 16px glyph has room for about four
 * parallel strokes with a pixel between them, and keeps that air at the finer
 * line it is shown with now: two
 * sliders rather than three, a lens and a pupil as small solid dots rather
 * than rings, and no plus squeezed inside a square.
 *
 * The pair `cursor` / `magnet` / `text` also exist in the tool registry, at 24.
 * They are drawn twice on purpose: a rail button and a toolbar button are
 * different sizes, and the whole point of a second grid is not scaling one
 * drawing to both.
 *
 * The tier also carries a glyph for each chart type and transform, under
 * `chart-<id>` (see `chartTypeIcon`), so a chart-type menu reads from the
 * same set as the buttons around it. A layout picker's tiles are derived
 * rather than listed (`layoutIconPath`).
 */
export declare const CHROME_ICONS: Readonly<Record<string, string>>;
/**
 * The fills of the chrome glyphs' marks, as `DRAWING_TOOL_ACCENTS` is for the
 * tools: each mark is outlined in the glyph's path, and this paints it solid.
 * At 16px a ring of radius 1 is mostly line already, so the fill matters
 * most for the rings of radius 2: the slider knobs, a head, a line's markers.
 */
export declare const CHROME_ICON_ACCENTS: Readonly<Record<string, string>>;
/**
 * Chrome glyphs meant to be painted solid. Paths carry no presentation
 * attributes, so the fill is applied by the wrapper (`chromeIconSvg` does it,
 * a host with its own wrapper reads this set) and the registry stays pure.
 */
export declare const CHROME_ICON_FILLED: ReadonlySet<string>;
/** The chrome glyph for an id, or `undefined` when there is none. */
export declare function chromeIcon(id: string): string | undefined;
/** The filled accent for a chrome glyph, or `undefined` when it has none. */
export declare function chromeIconAccent(id: string): string | undefined;
/** Every id the chrome tier covers. */
export declare function chromeIconIds(): string[];
/**
 * The chrome glyph for a chart type or a transform, by its id: a registered
 * type (`candlestick`, `point-figure`) or one of the transforms that render
 * as candles (`heikin-ashi`, `renko`, `range-bars`, `line-break`). It is the
 * `chart-<id>` entry of `CHROME_ICONS`, so `chromeIconSvg('chart-' + id)`
 * draws the same picture. `undefined` for a type a host registered itself,
 * which has no glyph until the host draws one.
 */
export declare function chartTypeIcon(type: string): string | undefined;
/** One chart's place in a layout glyph: a cell, and how many rows and columns it spans. */
export interface LayoutIconSlot {
    readonly row: number;
    readonly column: number;
    /** Default 1. */
    readonly rowSpan?: number;
    /** Default 1. */
    readonly columnSpan?: number;
}
/**
 * A chrome glyph for a grid of charts: the frame, split into `rows` by
 * `columns` cells, with the dividers inside a spanning slot left out, so a
 * chart that spans two cells reads as one pane. Cells no slot claims are
 * drawn as their own panes. Without `slots`, every cell is one chart.
 *
 * Derived rather than drawn per layout, so a host's layout picker gets a
 * tile for every layout it offers, uneven ones included, without an entry in
 * this registry for each. The path is on the chrome grid and to its rules
 * (whole units, the 2..14 live area, no presentation attributes), and draws
 * through the chrome attribute bag like any `CHROME_ICONS` value.
 *
 * One to four a side: twelve units split four ways leaves clear space
 * between two lines even at the 2px stroke the set was drawn for, and five
 * would close it up. Throws a
 * `RangeError` for anything else, and for a slot outside the grid or over
 * another. A chart grid takes up to eight a side, so a caller that draws the
 * current layout falls back to the `layout` glyph past four.
 */
export declare function layoutIconPath(rows: number, columns: number, slots?: readonly LayoutIconSlot[]): string;
