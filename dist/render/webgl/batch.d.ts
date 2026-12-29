/**
 * The vertex batch the WebGL2 backend fills during a frame and flushes in one
 * draw call. Every shape is one quad (four vertices, six indices) carrying a
 * signed-distance description of itself, so the fragment shader can compute
 * an analytic coverage at its edge:
 *
 *   x y            device px
 *   r g b a        premultiplied colour
 *   u v            position in the shape's own frame (centre 0,0, device px)
 *   hx hy          half extents of the shape's inner box
 *   rad            corner radius added to that box
 *
 * A rect is a box with no radius, a round-capped line is a box of zero
 * height with the half line width as radius (a capsule), a marker dot is a
 * capsule of zero length, and a solid triangle sets its extents so large no
 * fragment is ever near an edge. One layout, one program, one draw call, in
 * submission order, which is what keeps a wick under its body and an area
 * fill under its line without sorting anything.
 *
 * Index pattern is fixed per quad slot and identical for every batch, so the
 * device uploads an index buffer only when a batch outgrows the one it has;
 * a frame that fits the capacity from the last one allocates nothing.
 */
import type { PremultipliedRgba } from './color.js';
export declare const FLOATS_PER_VERTEX = 11;
export declare const VERTICES_PER_QUAD = 4;
export declare const INDICES_PER_QUAD = 6;
/** Byte offsets of each attribute inside a vertex, for `vertexAttribPointer`. */
export declare const OFFSET_POS = 0;
export declare const OFFSET_COLOR = 8;
export declare const OFFSET_LOCAL = 24;
export declare const OFFSET_SHAPE = 32;
export declare const VERTEX_BYTES: number;
/**
 * A half extent that puts every fragment of a quad far inside its shape. The
 * shader's coverage saturates to one there, so a fill with these extents has
 * hard edges: the triangles of an area or a band meet edge to edge and must
 * not each fade at the seam.
 */
export declare const SOLID = 1000000;
export declare class VertexBatch {
    vertices: Float32Array;
    indices: Uint32Array;
    quadCount: number;
    private _capacity;
    constructor(capacity?: number);
    get capacity(): number;
    get vertexCount(): number;
    get indexCount(): number;
    get floatCount(): number;
    /** Empty the batch for the next frame. Keeps every buffer. */
    reset(): void;
    /**
     * An axis-aligned rectangle in device px. Edges on whole pixels cover
     * exactly those pixels; fractional edges get analytic coverage, the way a
     * 2D `fillRect` does. The quad only grows a one-pixel skirt for the
     * anti-aliased fringe when an edge is fractional, so the integer rects a
     * candle is made of rasterise no fragment outside themselves.
     */
    rect(x: number, y: number, w: number, h: number, color: PremultipliedRgba): void;
    /**
     * A stroked segment of half width `hw` between two device-px points.
     * `round` gives it the round caps a series line is stroked with (a capsule,
     * so two segments meeting at a point also form a round join); otherwise it
     * is cut square at both ends, the default butt cap. A zero-length round
     * segment is a dot of radius `hw`; a zero-length butt one is nothing.
     */
    segment(x0: number, y0: number, x1: number, y1: number, hw: number, color: PremultipliedRgba, round: boolean): void;
    /**
     * A solid quad with a colour per corner, in strip order (the two triangles
     * are 0-1-2 and 2-1-3), for gradient fills. No anti-aliasing: these tile
     * edge to edge under a line that covers the seam.
     */
    quad(x0: number, y0: number, c0: PremultipliedRgba, x1: number, y1: number, c1: PremultipliedRgba, x2: number, y2: number, c2: PremultipliedRgba, x3: number, y3: number, c3: PremultipliedRgba): void;
    /** A solid triangle: a quad whose last corner repeats, leaving one triangle degenerate. */
    triangle(x0: number, y0: number, c0: PremultipliedRgba, x1: number, y1: number, c1: PremultipliedRgba, x2: number, y2: number, c2: PremultipliedRgba): void;
    /** Reserve one quad slot; returns the float offset of its first vertex. */
    private _claim;
    private _vertex;
    private _grow;
    /** Write the fixed two-triangle pattern for every slot from `from` up. */
    private _fillIndices;
}
