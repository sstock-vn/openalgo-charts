/**
 * The pointer gestures that make no drawing of their own. Shift+click on
 * empty chart space lays down a ruler for a moment: a preview of the measure
 * tool from the click to the pointer, gone on the next click or on Escape.
 * Ctrl+drag on empty space draws a box that selects every drawing it touches.
 * The eraser, a mode rather than a modifier, deletes what a click or a drag
 * touches, as one undo step when the pointer lets go.
 *
 * Nothing here enters the model. A ruler is a preview, painted in the slot a
 * shape being placed uses, so it is never saved, never an undo step, never
 * announced as a drawing and never carried to another chart by a link. A box
 * only selects.
 *
 * A drag on empty space pans the chart, and the chart decides that on the
 * press, before any gesture sees the pointer. So the box is made ready ahead
 * of the press: while Ctrl is held over empty space with no tool armed, the
 * gestures ask for placement mode, in which a press is reported as pointer
 * moves and clicks instead of a pan. The pointer reports carry the keys held,
 * and the hover report says whether anything is under the pointer; the chart
 * gets its pan back on the first report that no longer holds.
 */
import type { PlotRect } from '../index.js';
import type { Drawing, DrawingPoint, DrawingStyle } from './types.js';
import type { DrawingGestureOptions } from './controller-types.js';
import type { GestureLayer } from './gesture-layer.js';
/** The modifier keys a pointer report carried. `mod` is Ctrl or Cmd. */
export interface GestureKeys {
    shift: boolean;
    mod: boolean;
    alt: boolean;
}
/** A chart click as the gestures read it. */
interface GestureClick {
    id: string | null;
    time: number;
    price: number | null;
    paneIndex: number;
    viaDrag?: boolean;
    /** Container x and pane-local y. */
    point?: {
        x: number;
        y: number;
    };
    keys: GestureKeys;
}
/** A pointer report as the gestures read it: container px, and whether a button is held. */
interface GesturePointer {
    paneIndex: number | null;
    point: {
        x: number;
        y: number;
    } | null;
    pressed: boolean;
    keys: GestureKeys;
    /** A fingertip: the eraser reaches as far as a touch grabs. */
    touch: boolean;
}
/** Where the pointer is, in data space, on which pane. */
interface GestureCursor {
    time: number;
    price: number;
    paneIndex: number;
}
/** What the gestures need of the controller that owns them. */
interface GestureHost {
    /** The armed drawing tool, or null. */
    tool(): string | null;
    /** The gestures the host has left on. */
    options(): Required<DrawingGestureOptions>;
    /** Where a click at `point` lands on `paneIndex`, the magnet included. */
    aim(point: DrawingPoint, paneIndex: number): DrawingPoint;
    /** The style a preview is painted in. */
    style(): DrawingStyle;
    /** Paint the preview slot again: what `ruler` returns has changed. */
    preview(): void;
    emit(event: string, payload: unknown): void;
    /** The drawings, in paint order. */
    drawings(): readonly Drawing[];
    /** The selection, and a replacement of it. */
    selection(): readonly string[];
    select(ids: readonly string[]): void;
    /** A pane's top layer, made on first use when `make` is set. */
    layer(paneIndex: number, make?: boolean): GestureLayer | undefined;
    /** Leave these drawings unpainted until told otherwise: what an eraser drag has touched. */
    hide(ids: ReadonlySet<string>): void;
    /** Delete these drawings, as one undo step. */
    erase(ids: readonly string[]): void;
    /** A pane's plot in container px, or null for one with no plot on screen. */
    plotRect(paneIndex: number): PlotRect | null;
    /** What `wantsPlacement` answers may have changed: read it again. */
    placement(): void;
}
export declare class DrawingGestures {
    private readonly _host;
    /**
     * The temporary ruler: `held` once a ruler-mode one is set down (it stops
     * following), `pressed` while its start is the press a drag began with.
     */
    private _measure;
    /** Ruler mode (`DrawingController.setRuler`): the next click or press puts a ruler down. */
    private _ruling;
    private _box;
    /** The keys held as of the last pointer report. */
    private _keys;
    /** Any hit under the pointer, a drawing's or anything else's: a box starts only over nothing. */
    private _hit;
    /** The last position the pointer hovered at, where a press it makes lands. */
    private _over;
    /** A pick is waiting for its click: it owns the press. */
    private _picking;
    /** Whether a press now is a box: what placement mode was last asked for by. */
    private _ready;
    /** Swallow the release half of the gesture just finished. */
    private _swallow;
    /** The drawing the last click landed on, which a double-click that follows is on. */
    private _clicked;
    private _eraser;
    /** An eraser drag: where it last was on its pane, in plot px, and what it has touched. */
    private _sweep;
    /** The pane the eraser's ring is on. */
    private _ringPane;
    constructor(host: GestureHost);
    /** Whether a temporary measure is on the chart. */
    measuring(): boolean;
    /**
     * A click the gestures take, true when it was theirs and nothing else is
     * to act on it. Any click ends a ruler: it is there to be read and let go
     * of, and a click that also selected or placed something would be two acts
     * for one press. A Shift+click on empty space, with no tool armed, starts
     * one; with a tool armed Shift is the angle lock, and on a drawing it adds
     * to the selection.
     */
    click(p: GestureClick): boolean;
    /**
     * A double-click with no tool armed, on the drawing its clicks landed on:
     * `drawing:dblclick` (`{ id }`), and the chart's own double-click action
     * (a view reset) is left out, as for any listener that took the press.
     */
    doubleClick(e: {
        handled?: boolean;
    }): void;
    /**
     * Follow the pointer with the ruler's far end, on the pane it started on.
     * True when the ruler moved. A pointer off that pane leaves the end where
     * it last was, so the reading stays up while the hand passes elsewhere.
     */
    follow(cursor: GestureCursor | null): boolean;
    /** The ruler as the preview slot paints it, or null when there is none. */
    ruler(): Drawing | null;
    /** Take the ruler away. True when there was one. */
    endMeasure(): boolean;
    /** End every gesture in hand: the chart under it changed, or the controller is going. */
    reset(): void;
    ruling(): boolean;
    /** Turn ruler mode on or off; off takes a ruler down with it. True when that changed anything. */
    setRuler(active: boolean): boolean;
    /**
     * A press in ruler mode with no ruler down starts one where the pointer
     * went down (its last hover: the chart reports no press), so a drag reads
     * as it goes. True when it did.
     */
    press(at: GestureCursor): boolean;
    private _start;
    /**
     * A click in ruler mode is the ruler's. The first starts it (the press half
     * of a drag only moves the start a press put down to the exact press); the
     * next, or a drag's release, holds it still; the one after takes it away
     * and ends the mode.
     */
    private _rulerClick;
    erasing(): boolean;
    /** Turn eraser mode on or off. True when that changed anything. */
    setEraser(active: boolean): boolean;
    /**
     * A click in eraser mode is the eraser's, whatever it lands on. The press
     * half of a drag ends the sweep, and its release half is swallowed; a click
     * with no drag deletes the drawing it hit, and one on empty space nothing.
     */
    private _eraserClick;
    /** A pointer report in eraser mode: the ring follows it, and a pressed one sweeps. */
    private _eraserPointer;
    /** Delete what the sweep touched, as one step. */
    private _commitSweep;
    /** Give back what an interrupted sweep hid, deleting nothing. */
    private _dropSweep;
    /** Put the eraser's ring on `pane` at `at`, or take it off. */
    private _ring;
    /** The hit id under the pointer, as the chart's hover reports it. */
    hover(id: string | null): void;
    /** A pick started or ended: while one waits, a press is its. */
    picking(active: boolean): void;
    /** Whether a gesture needs the chart's press: a box in hand, or one ready to start. */
    wantsPlacement(): boolean;
    /** A crosshair report: follow the keys and the hover position, and grow a box in hand. */
    pointer(p: GesturePointer): void;
    /**
     * Start a box on `pane` where the press landed: the last hover position
     * when it was on this pane, since the chart reports no press, else here.
     */
    private _startBox;
    private _growBox;
    /**
     * The clicks a box's release makes. The press half comes first and ends
     * the box, at the exact press point, and the release half after it is
     * swallowed. A click with no drag behind it is not a box: it goes on as
     * the click it is, Ctrl+click on empty space.
     */
    private _boxClick;
    private _finishBox;
    private _dropBox;
    /**
     * Select what `box` touches, added to what it started with under Shift.
     * While the box grows this is skipped once it would cost too much a frame;
     * the release always selects.
     */
    private _selectBox;
}
export {};
