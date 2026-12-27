/**
 * Seven more tools: a filled arrow marker, text pinned to the screen, the
 * triangle and three-drives patterns, a projection sector, a pitchfork's fan
 * and a fixed-proportion Gann square. Geometry stays in media pixels, built
 * by `geometryTool` like the other analysis tools.
 */
import type { DrawingPoint, DrawingTool, ExpandContext, FibLevel, ScreenPoint } from './types';
import { composeSettings, FILL_FIELDS, FONT_FIELDS, LEVEL_FIELDS, LINE_FIELDS, SHOW_LABELS_FIELD } from './schema';
import { activeLevels, cloneLevels } from './levels';
import {
  clippedLine,
  clipPolygon,
  crossingAt,
  finitePoint,
  geometryTool,
  interpolate,
  isPeak,
  midpoint,
  type DrawingGeometry,
  type GeometryLabel,
  type GeometryPath,
} from './advanced-shared';
import { TEXT } from './annotation-tools';

const empty = (): DrawingGeometry => ({ paths: [] });
const LINE_FILL_LABELS = composeSettings([LINE_FIELDS, FILL_FIELDS, SHOW_LABELS_FIELD, FONT_FIELDS]);

/** A ratio as a reader writes it: two places at most, no trailing zeros (1.83, 2). */
const ratioText = (value: number): string => String(Math.round(value * 100) / 100);

/** Each named point's letter on a box, above a peak and below a trough. */
function pointLetters(names: readonly string[], pts: readonly ScreenPoint[], color: string): GeometryLabel[] {
  return pts.flatMap((p, i) => {
    const text = names[i];
    if (!text || !finitePoint(p)) return [];
    return [{ at: p, side: isPeak(pts, i) ? 'above' : 'below', gap: 8, text, box: true, color } satisfies GeometryLabel];
  });
}

/** Where the infinite lines through a, b and through c, d cross, or null when they run parallel. */
function crossing(a: ScreenPoint, b: ScreenPoint, c: ScreenPoint, d: ScreenPoint): ScreenPoint | null {
  const t = crossingAt(a, b, c, d);
  return t === null ? null : interpolate(a, b, t);
}

/** The arrow marker's head from a one-click tail: this many px right and up. */
const ARROW_REACH_PX = 60;

/**
 * The arrow marker's anchors from one click: the
 * click is the tail and the head sits {@link ARROW_REACH_PX} up and to the
 * right on screen, or a few visible bars on and a percent up without a
 * pixel mapping. Both stay handles.
 */
function arrowAnchors(clicked: readonly [DrawingPoint, ...DrawingPoint[]], ctx: ExpandContext): DrawingPoint[] {
  const tail = clicked[0];
  const at = ctx.toPixel?.(tail) ?? null;
  const head = at === null ? null : (ctx.fromPixel?.({ x: at.x + ARROW_REACH_PX, y: at.y - ARROW_REACH_PX }) ?? null);
  if (head !== null) return [{ ...tail }, head];
  const bars = Math.max(3, Math.round(ctx.visibleBars * 0.05));
  return [{ ...tail }, { time: tail.time + Math.max(1, ctx.barSeconds) * bars, price: tail.price + (Math.abs(tail.price) * 0.01 || 1) }];
}

/**
 * A filled arrow from the first anchor to the second: a fine tail widening to
 * a broad head. One click places it (`expand` adds the head); `angleLock`
 * still holds Shift's 45 degree steps when either end is dragged.
 */
const arrowMarker = geometryTool(
  {
    id: 'arrow-marker',
    name: 'Arrow Marker',
    points: 1,
    angleLock: true,
    defaultStyle: { fill: true, fillOpacity: 1 },
    settings: composeSettings([LINE_FIELDS, FILL_FIELDS]),
    expand: arrowAnchors,
  },
  (c) => {
    const [a, b] = c.pts;
    if (b === undefined) return empty();
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy);
    if (!(len >= 1)) return empty();
    const ux = dx / len,
      uy = dy / len;
    const head = Math.max(8, Math.min(len * 0.3, 80)),
      half = head * 0.4,
      neck = half * 0.45;
    const at = (along: number, side: number): ScreenPoint => ({ x: a.x + ux * along - uy * side, y: a.y + uy * along + ux * side });
    const base = len - head;
    return {
      paths: [{ points: [at(0, 1.5), at(base, neck), at(base, half), b, at(base, -half), at(base, -neck), at(0, -1.5)], closed: true, fill: true }],
    };
  },
);

/** Text that keeps its place on the screen while the chart scrolls under it. */
export const ANCHORED_TEXT: DrawingTool = { ...TEXT, id: 'anchored-text', name: 'Anchored Text', placeIn: 'viewport' };

/**
 * Four turns, A to D, inside two converging sides: A to C and B to D run on,
 * dotted, to where they meet, and the triangle they close is shaded.
 */
const trianglePattern = geometryTool(
  {
    id: 'triangle-pattern',
    name: 'Triangle Pattern',
    points: 4,
    defaultStyle: { fill: true, fillOpacity: 0.15, showLabels: true },
    settings: LINE_FILL_LABELS,
  },
  (c) => {
    const pts = c.pts.slice(0, 4);
    if (pts.length < 2) return empty();
    const paths: GeometryPath[] = [];
    if (pts.length === 4) {
      const [a, b, cc, d] = pts as [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint];
      const apex = crossing(a, cc, b, d);
      // Sides that meet ahead of the last turn close on the apex; any other pair runs on to the plot's edge.
      const ahead = apex !== null && apex.x > Math.max(cc.x, d.x);
      const upper = ahead ? [a, apex] : clippedLine(a, cc, c.rc, 0, Infinity);
      const lower = ahead ? [b, apex] : clippedLine(b, d, c.rc, 0, Infinity);
      const [u0, u1] = upper,
        [l0, l1] = lower;
      if (u0 !== undefined && u1 !== undefined && l0 !== undefined && l1 !== undefined) {
        // Meeting ahead, both sides end on the apex (u1 is l1), so the three corners are A, the apex and B.
        paths.push({ points: clipPolygon(ahead ? [a, u1, b] : [u0, u1, l1, l0], c.rc), closed: true, fill: true, stroke: false });
      }
      paths.push({ points: [...upper], dash: 'dotted' }, { points: [...lower], dash: 'dotted' });
    }
    for (let i = 1; i < pts.length; i++) paths.push({ points: [pts[i - 1]!, pts[i]!] }); // i is in range
    return { paths, labels: c.drawing.style.showLabels === false ? [] : pointLetters(['A', 'B', 'C', 'D'], pts, c.drawing.style.color ?? '') };
  },
);

/**
 * Three drives and the two corrections between them, seven turns in all. A
 * dotted line joins each drive's end to the next, labelled with how far that
 * drive ran against the correction before it.
 */
export const THREE_DRIVES = geometryTool(
  {
    id: 'three-drives',
    name: 'Three Drives Pattern',
    points: 7,
    defaultStyle: { showLabels: true },
    settings: composeSettings([LINE_FIELDS, SHOW_LABELS_FIELD, FONT_FIELDS]),
  },
  (c) => {
    const pts = c.pts.slice(0, 7),
      data = c.drawing.points;
    const paths: GeometryPath[] = [];
    for (let i = 1; i < pts.length; i++) paths.push({ points: [pts[i - 1]!, pts[i]!] }); // i is in range
    const labels: GeometryLabel[] = [];
    for (const [from, to] of [
      [1, 3],
      [3, 5],
    ] as const) {
      const p = pts[from],
        q = pts[to];
      if (p === undefined || q === undefined) continue;
      paths.push({ points: [p, q], dash: 'dotted' });
      const correction = Math.abs((data[from + 1]?.price ?? NaN) - (data[from]?.price ?? NaN));
      const drive = Math.abs((data[to]?.price ?? NaN) - (data[from + 1]?.price ?? NaN));
      if (c.drawing.style.showLabels !== false && correction > 0 && Number.isFinite(drive)) {
        labels.push({ at: midpoint(p, q), side: 'above', gap: -6, text: ratioText(drive / correction), box: true, color: c.drawing.style.color });
      }
    }
    return { paths, labels };
  },
);

/**
 * A sector about the first anchor: its radius reaches the second, and it
 * sweeps round towards the third, read for its direction only.
 */
const projection = geometryTool(
  {
    id: 'projection',
    name: 'Projection',
    points: 3,
    defaultStyle: { fill: true, fillOpacity: 0.2, color: '#9598a1' },
    settings: composeSettings([LINE_FIELDS, FILL_FIELDS]),
  },
  (c) => {
    const [o, p, q] = c.pts;
    if (o === undefined || p === undefined) return empty();
    const r = Math.hypot(p.x - o.x, p.y - o.y);
    if (!(r > 0)) return empty();
    const start = Math.atan2(p.y - o.y, p.x - o.x);
    if (q === undefined) return { paths: [{ points: [o, p] }] };
    let sweep = Math.atan2(q.y - o.y, q.x - o.x) - start;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    const end = { x: o.x + r * Math.cos(start + sweep), y: o.y + r * Math.sin(start + sweep) };
    return {
      paths: [
        {
          points: [],
          arc: { center: o, rx: r, ry: r, start, sweep, sector: true },
          closed: true,
          fill: true,
          fillGradient: { from: p, to: end, colors: [c.drawing.style.fillColor ?? '#2962ff', '#e91e63'] },
        },
      ],
    };
  },
);

/** The median (0), a half way line (0.5) and the outer lines (1), as fractions of the half handle. */
const FAN_LEVELS: readonly FibLevel[] = [
  { ratio: 0, color: '#f23645' },
  { ratio: 0.5, color: '#00bcd4' },
  { ratio: 1, color: '#2962ff' },
];

/**
 * A pitchfork's levels as rays from its pivot rather than parallels: each
 * passes through its level's point on the handle between the second and
 * third anchors, and the band out to each level is shaded in its colour.
 */
const pitchfan = geometryTool(
  {
    id: 'pitchfan',
    name: 'Pitchfan',
    points: 3,
    // Each band is shaded in its level's colour, so the fill offers its switch and opacity but no colour of its own.
    defaultStyle: { fill: true, fillOpacity: 0.2, color: '#f23645', showLabels: false, levels: cloneLevels(FAN_LEVELS) },
    settings: composeSettings([LINE_FIELDS, FILL_FIELDS.filter((f) => f.path !== 'style.fillColor'), LEVEL_FIELDS]),
  },
  (c) => {
    const [o, b, e] = c.pts;
    if (o === undefined || b === undefined) return empty();
    if (e === undefined) return { paths: [{ points: [o, b] }] };
    const mid = midpoint(b, e);
    const levels = activeLevels(c.drawing.style.levels, FAN_LEVELS).sort((x, y) => x.ratio - y.ratio);
    const reach = (t: ScreenPoint): ScreenPoint => {
      const len = Math.hypot(t.x - o.x, t.y - o.y);
      const k = len > 0 ? (Math.hypot(c.rc.plotWidth, c.rc.plotHeight) * 2 + Math.hypot(o.x, o.y)) / len : 0;
      return { x: o.x + (t.x - o.x) * k, y: o.y + (t.y - o.y) * k };
    };
    const fills: GeometryPath[] = [],
      rays: GeometryPath[] = [],
      labels: GeometryLabel[] = [];
    let previous: { up: ScreenPoint; down: ScreenPoint } | null = null;
    for (const level of levels) {
      const up = interpolate(mid, b, level.ratio),
        down = interpolate(mid, e, level.ratio);
      for (const t of level.ratio === 0 ? [mid] : [up, down]) {
        rays.push({ points: [...clippedLine(o, t, c.rc, 0, Infinity)], color: level.color });
        if (c.drawing.style.showLabels === true)
          labels.push({ at: { x: t.x + 4, y: t.y - 4 }, text: level.label ?? ratioText(level.ratio), color: level.color });
      }
      if (previous !== null && c.drawing.style.fill === true) {
        for (const [inner, outer] of [
          [previous.up, up],
          [previous.down, down],
        ] as const) {
          fills.push({ points: clipPolygon([o, reach(inner), reach(outer)], c.rc), closed: true, fill: true, stroke: false, fillColor: level.color });
        }
      }
      previous = { up, down };
    }
    // The handle between the second and third anchors is in the drawing's own colour.
    return { paths: [...fills, ...rays, { points: [b, e] }], labels };
  },
);

/**
 * A Gann square of fixed proportions about its first anchor. The second
 * anchor sits on the first arc, on the 1x1 line, and sets the square's side;
 * the second arc passes through the square's far corner, and the frame is
 * twice the side, shaded inside that arc and tinted beyond it.
 */
const gannFixed = geometryTool(
  {
    id: 'gann-square-fixed',
    name: 'Gann Square Fixed',
    points: 2,
    defaultStyle: { fill: true, fillOpacity: 0.2, color: '#ff9800' },
    settings: composeSettings([LINE_FIELDS, FILL_FIELDS]),
  },
  (c) => {
    const [a, b] = c.pts;
    if (a === undefined || b === undefined) return empty();
    const side = Math.hypot(b.x - a.x, b.y - a.y);
    if (!(side > 0)) return empty();
    const sx = b.x >= a.x ? 1 : -1,
      sy = b.y <= a.y ? -1 : 1;
    const at = (fx: number, fy: number): ScreenPoint => ({ x: a.x + sx * side * fx, y: a.y + sy * side * fy });
    // Arcs open from the side away from the frame: angles measured on the canvas, y down.
    const start = sx > 0 ? (sy < 0 ? -Math.PI / 2 : 0) : sy < 0 ? Math.PI : Math.PI / 2;
    const arc = (k: number, fill: boolean): GeometryPath => ({
      points: [],
      arc: { center: a, rx: side * k, ry: side * k, start, sweep: Math.PI / 2, sector: fill },
      ...(fill ? { closed: true, fill: true, stroke: false } : {}),
    });
    const frame = [at(0, 0), at(2, 0), at(2, 2), at(0, 2)];
    // The tint is the frame outside the second arc, so it never lies under the shading inside it.
    const outside = [at(Math.SQRT2, 0), at(2, 0), at(2, 2), at(0, 2), at(0, Math.SQRT2)];
    for (let i = 1; i < 16; i++) {
      const t = ((i / 16) * Math.PI) / 2;
      outside.push(at(Math.SQRT2 * Math.sin(t), Math.SQRT2 * Math.cos(t)));
    }
    return {
      paths: [
        { points: clipPolygon(outside, c.rc), closed: true, fill: true, stroke: false, fillColor: '#00bcd4' },
        arc(Math.SQRT2, true),
        { points: frame, closed: true, color: '#787b86' },
        { points: [at(1, 0), at(1, 2)] },
        { points: [at(0, 1), at(2, 1)] },
        arc(1, false),
        arc(Math.SQRT2, false),
        { points: [...clippedLine(a, at(1, 3), c.rc, 0, Infinity)], color: '#4caf50' },
        { points: [...clippedLine(a, at(1, 1), c.rc, 0, Infinity)], color: '#4caf50' },
        { points: [...clippedLine(a, at(2, 1), c.rc, 0, Infinity)], color: '#089981' },
      ],
    };
  },
);

/** The seven, in the order the catalog lists them. Registration is owned by the built-in tool list. */
export const EXTRA_DRAWING_TOOLS: readonly DrawingTool[] = [
  arrowMarker,
  ANCHORED_TEXT,
  trianglePattern,
  THREE_DRIVES,
  projection,
  pitchfan,
  gannFixed,
];
