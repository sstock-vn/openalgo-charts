import { type KeyScope } from './keymap.js';
import type { WidgetImpl } from './widget.js';
/**
 * The slice of the shell the keyboard reads and drives. `_inChart` stays on
 * the shell because the engine's shortcut routing asks it too.
 */
export interface KeysHost {
    readonly draw: WidgetImpl['draw'];
    readonly alerts: WidgetImpl['alerts'];
    readonly context: WidgetImpl['context'];
    readonly root: WidgetImpl['root'];
    readonly _doc: WidgetImpl['_doc'];
    readonly _opts: WidgetImpl['_opts'];
    readonly _keymap: WidgetImpl['_keymap'];
    readonly _chartEl: WidgetImpl['_chartEl'];
    readonly _dataStatus: WidgetImpl['_dataStatus'];
    readonly _rail: WidgetImpl['_rail'];
    readonly _cleanups: WidgetImpl['_cleanups'];
    _pointerInside: WidgetImpl['_pointerInside'];
    _pointerInChart: WidgetImpl['_pointerInChart'];
    readonly _inChart: WidgetImpl['_inChart'];
}
/** The scopes a chord is resolved in, innermost first. The keymap asks on every key. */
export declare function keyScopes(this: KeysHost): KeyScope[];
/**
 * Every chord the shell owns: the editing keys, Escape, the tool chords and
 * `?`. Each has a command, the name a user's rebinding is saved under; the
 * keys a convention fixes (Escape, Enter, Backspace, the arrows) and `?`,
 * the only way into the editor, are registered as not rebindable.
 */
export declare function installKeys(this: KeysHost): void;
/**
 * Make the saved chords the keymap's. The shell runs it at mount; a store
 * that fills after mount runs it again once loaded, which moves only what
 * differs and writes back the record it read.
 */
export declare function restoreKeymap(this: KeysHost): void;
/** The pointer facts `keyScopes` and `_inChart` read; the listeners go with the shell. */
export declare function trackPointer(this: KeysHost): void;
