/** Internal drawing geometry in media pixels, shared by paint and hit testing. */
import type { PrimitiveRenderContext } from '../index.js';
import type { AnchoredTool, DrawContext, Drawing, DrawingTool, HitContext, ScreenPoint, ToolAnchors } from './types.js';
export interface GeometryPath {
    points: ScreenPoint[];
    /** Native canvas curve; points are unused when present. Radii are media px. */
    arc?: GeometryArc;
    closed?: boolean;
    /** Filled paths use the drawing's fill settings. */
    fill?: boolean;
    /** False permits fill polygons without introducing visible end caps. */
    stroke?: boolean;
    color?: string | undefined;
    /** This path's fill, over the drawing's fill colour; the drawing's fill switch and opacity still apply. */
    fillColor?: string | undefined;
    /** A fill that runs from one colour at `from` to the other at `to`, in place of a flat one. */
    fillGradient?: {
        from: ScreenPoint;
        to: ScreenPoint;
        colors: readonly [string, string];
    } | undefined;
    /** This path's stroke dash, over the drawing's line style: a guide line beside the solid legs. */
    dash?: 'solid' | 'dashed' | 'dotted' | undefined;
}
interface GeometryArc {
    center: ScreenPoint;
    rx: number;
    ry: number;
    start: number;
    sweep: number;
    /** Close a filled arc through its center, for a circular sector. */
    sector?: boolean;
}
export interface GeometryLabel {
    at: ScreenPoint;
    text: string;
    color?: string | undefined;
    /**
     * Drawn inside a ring, as a circled wave label is. Painted with the text,
     * where it lands after the collision search, because a ring worked out
     * from `at` would stay behind when the label moves to another lane.
     */
    ring?: boolean;
    /**
     * A label that names the point `at`: centred on it, on this side of it, and
     * `gap` px clear of it measured to the label's ink, its ring included, so a
     * wide label's ring stands as far off as a narrow one's. Without it the
     * label's bottom left corner is `at`.
     */
    side?: 'above' | 'below';
    gap?: number;
    /** The text size in CSS px, where the drawing's own text sets none. */
    size?: number;
    /** Set on a filled box in the label's colour, the text in white: a point's letter, a ratio's value. */
    box?: boolean;
}
export interface DrawingGeometry {
    paths: GeometryPath[];
    labels?: GeometryLabel[];
}
/** Builds from media-px anchors, as many as the tool declares (`ToolAnchors`). */
type GeometryBuilder<N extends number = number> = (c: HitContext & ToolAnchors<N>) => DrawingGeometry;
export declare const midpoint: (a: ScreenPoint, b: ScreenPoint) => ScreenPoint;
export declare const interpolate: (a: ScreenPoint, b: ScreenPoint, t: number) => ScreenPoint;
export declare const finitePoint: (p: ScreenPoint) => boolean;
/** A numeric `props` entry held to `min..max`, or `fallback` when it is not a finite number. */
export declare function numericProp(d: Drawing, key: string, fallback: number, min: number, max: number): number;
/** Clip a parametric segment, ray or line to the plot, including vertical rays. */
export declare function clippedLine(a: ScreenPoint, b: ScreenPoint, rc: Pick<PrimitiveRenderContext, 'plotWidth' | 'plotHeight'>, from?: number, to?: number): [] | [ScreenPoint, ScreenPoint];
export declare function extendedLine(a: ScreenPoint, b: ScreenPoint, c: HitContext): ScreenPoint[];
/** Clip a convex fill polygon without cutting off corners between ray exits. */
export declare function clipPolygon(points: readonly ScreenPoint[], rc: Pick<PrimitiveRenderContext, 'plotWidth' | 'plotHeight'>): ScreenPoint[];
/** Even-odd polygon membership follows Canvas's explicit fill rule. */
export declare function insidePolygon(x: number, y: number, points: readonly ScreenPoint[]): boolean;
/** A bounded polyline approximation used identically for stroke and distance. */
export declare function sampleArc(center: ScreenPoint, rx: number, ry: number, start: number, sweep: number): ScreenPoint[];
export declare function geometryDistance(x: number, y: number, geometry: DrawingGeometry, drawing: Drawing, dpr?: number): number | null;
export declare function paintGeometry(c: DrawContext, geometry: DrawingGeometry): void;
/** Wrap a pure media-pixel builder in the existing device-pixel draw contract. */
export declare function geometryTool<N extends number>(descriptor: Omit<AnchoredTool<N>, 'draw' | 'distance'>, build: GeometryBuilder<N>): DrawingTool;
/** Whether point `i` sits above the middle of its neighbours on screen, so its label goes above it. */
export declare function isPeak(points: readonly ScreenPoint[], i: number): boolean;
/** How far along a to b, as a fraction, the infinite line through c and d crosses it, or null when they run parallel. */
export declare function crossingAt(a: ScreenPoint, b: ScreenPoint, c: ScreenPoint, d: ScreenPoint): number | null;
export {};
