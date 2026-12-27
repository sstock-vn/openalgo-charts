import { type WidgetTranslationOptions } from './localization.js';
export interface LazyPart<T> {
    /** The module once it has arrived, else null. */
    now: T | null;
    /** Fetch it once: every caller shares the load in flight. */
    load(): Promise<T>;
}
/** A part fetched with `load` on first use. */
export declare function lazyPart<T>(load: () => Promise<T>): LazyPart<T>;
/**
 * What one control, or controls whose parts would replace each other, has on
 * its way: only its latest request is answered, once, however often it was
 * pressed while the part loaded.
 */
export interface PartSlot {
    waiting: object | null;
}
/**
 * A user's request for a part, from a control of the page. Once the part has
 * arrived a press opens it at once; until then the answer comes later, and
 * by then the user may have asked for something else or moved on.
 */
interface PartAsk {
    readonly slot: PartSlot;
    readonly doc: Document;
    /** The control that asked: pressing it again is asking again, not moving on. */
    readonly from?: Element | null | undefined;
}
/**
 * Run `use` with a part: at once when it has arrived, else when it does,
 * unless `live` says by then that whoever asked has gone. A failed load goes
 * to `failed` on the same terms. A request a user made (`ask`) is dropped
 * when a later one from its slot replaced it, and opens nothing when the
 * user moved on while it loaded: a press elsewhere, Escape, or typing into
 * another field. A part bundled in would have opened before any of those,
 * and one arriving after them would take the focus from what the user
 * turned to. A failure is still told, since the user did ask.
 */
export declare function usePart<T>(part: LazyPart<T>, use: (module: T) => void, failed: (error: unknown) => void, live: () => boolean, ask?: PartAsk): void;
/** What a part that could not load says: its name and the reason. */
export declare function partFailed(text: WidgetTranslationOptions, name: string, error: unknown): string;
/**
 * Fetch every part declared so far. The unit tests open the parts the way a
 * page does once they have arrived; the late and failed loads have tests of
 * their own.
 */
export declare function loadWidgetParts(): Promise<unknown[]>;
export {};
