/**
 * The widget keymap: one place every chord the shell, the rail and the
 * dialogs answer to is registered, resolved and listed.
 *
 * The engine has a `ShortcutManager` of its own for chart navigation (arrows,
 * zoom, fit) keyed on physical key codes, and the draw tier answers
 * `matchDrawingShortcut` and `keyToDrawingAction` from `e.key`. Neither knows
 * about the other, about the rail's focus, or about a dialog being open, so
 * the two collide silently: the tier's Alt+V picks a vertical line and the
 * engine's Alt+V toggles the vertical grid, and whichever listener ran first
 * won. This layer runs before both, in the capture phase, with scopes that
 * say where a chord applies, and it records every collision so the shortcuts
 * panel can show the truth rather than the intent.
 *
 * Bindings are written the way the draw tier writes them (`Alt+T`, `Mod+Z`,
 * `?`), from the key the event reports, not the physical code: a chord that
 * has to be read out to a user is a character, and `?` has no code that means
 * the same thing on every layout.
 *
 * A binding registered with a `command` can be moved to another chord by the
 * user. The command is the stable name, because the chord is exactly what
 * changes: a saved override says `tool:trend-line` goes to `Alt+Y`, and it
 * still means that after a release adds or reorders bindings. The engine's
 * commands are rebound here too, as `chart:<command>` in the engine's own
 * code-based grammar, so one editor and one saved record cover both.
 *
 * The class touches no DOM until `attach`, and `handle` takes any object
 * with the key fields, so every rule is testable without a browser.
 */
import { type ShortcutListItem } from '../index.js';
import { type WidgetContext } from './context.js';
/**
 * Where a binding applies. `global` always; `widget` while the pointer or the
 * focus is inside the widget; `chart` while either is on the chart itself;
 * `rail` while the focus is in the tool rail; `overlay` while a dialog or a
 * menu is open, when nothing else fires. The shell decides which are active
 * (see `setScopes`); they are tried narrowest first.
 */
export type KeyScope = 'global' | 'widget' | 'chart' | 'rail' | 'overlay' | (string & {});
/** The event fields the keymap reads. A DOM `KeyboardEvent` satisfies it. */
export interface KeyEventLike {
    key: string;
    code?: string;
    ctrlKey?: boolean;
    metaKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
    target?: unknown;
    preventDefault?(): void;
    stopPropagation?(): void;
    /** Used while a chord is being captured, so no other listener on the document sees the press. */
    stopImmediatePropagation?(): void;
}
/**
 * What runs for a chord. Return `false` to decline: the next binding on the
 * same chord (or the engine, or the browser) gets the key. Anything else
 * claims it, and the event is prevented and stopped.
 */
export type KeyAction = (e: KeyEventLike) => boolean | void;
export interface KeyBindingOptions {
    /** Shown in the shortcuts panel. Defaults to the chord itself. */
    label?: string;
    /** Section of the shortcuts panel. Default `Widget`. */
    group?: string;
    /** Gate read at key time; a false skips the binding without declining for others. */
    when?: (() => boolean) | undefined;
    /** Fire even when the focus is in a text field. Default false. */
    inText?: boolean;
    /** Keep out of the shortcuts panel (a binding that only exists to layer under another). */
    hidden?: boolean | undefined;
    /**
     * Declares that this binding shares its chord on purpose: it declines when
     * it does not apply, so an earlier widget binding or the engine's own
     * command on the same chord still fires. Without it a second registration
     * on a chord, or one on a chord the engine binds, is recorded as a conflict.
     */
    layered?: boolean | undefined;
    /**
     * The stable name of what the binding does (`undo`, `tool:trend-line`),
     * unique among live bindings. `rebind`, `reset` and a saved override name
     * the binding by it. A binding without one cannot be rebound. The `chart:`
     * prefix is kept for the engine's commands.
     */
    command?: string;
    /**
     * Whether a user may move the binding to another chord. Default: true when
     * it has a `command`. False keeps a key that a convention or a neighbouring
     * control depends on where it is: Escape, Enter, the arrows.
     */
    rebindable?: boolean;
}
export interface KeyBinding {
    /** Registration number, in the order bindings were made. */
    readonly id: number;
    /** Canonical chord in force (see `parseKeyCombo`): the default, or the user's. `''` while unbound. */
    readonly combo: string;
    /** The chord it was registered with, which `reset` returns it to. */
    readonly defaultCombo: string;
    /** Its stable name, or null for a binding registered without one. */
    readonly command: string | null;
    /** Whether `rebind` may move it. */
    readonly rebindable: boolean;
    readonly scope: KeyScope;
    readonly label: string;
    readonly group: string;
    readonly hidden: boolean;
    readonly inText: boolean;
    /** Shares its chord deliberately; see `KeyBindingOptions.layered`. */
    readonly layered: boolean;
    readonly action: KeyAction;
    readonly when?: (() => boolean) | undefined;
}
export interface KeyConflict {
    readonly combo: string;
    readonly scope: KeyScope;
    /** Label of the binding that fires. */
    readonly kept: string;
    /** Label of the binding that never will while the kept one claims. */
    readonly shadowed: string;
    /** `widget` for two widget bindings, `chart` when the engine's own keymap loses the chord. */
    readonly source: 'widget' | 'chart';
}
/** A binding that holds a chord, as a rebind or `conflictsFor` reports it. */
export interface KeyChordUse {
    /** Its command (`chart:<command>` for the engine's), or null for a binding registered without one. */
    readonly command: string | null;
    readonly label: string;
    readonly group: string;
    readonly source: 'widget' | 'chart';
    /** False for a fixed binding, which no rebind can take the chord from. */
    readonly rebindable: boolean;
}
/** What `rebind` or `reset` did. */
export interface KeyRebindResult {
    /** True when the command now has the chord asked for. */
    readonly ok: boolean;
    /**
     * Why it did not: the command is `unknown` or `fixed`, the chord is
     * `invalid` or `reserved` by the browser, or it is `taken` by the bindings
     * in `conflicts`. Absent on success.
     */
    readonly reason?: 'unknown' | 'fixed' | 'invalid' | 'reserved' | 'taken';
    /** The bindings on the chord: what stopped the change, or, with `replace`, what gave the chord up. */
    readonly conflicts: readonly KeyChordUse[];
}
/**
 * The user's chords by command, JSON-safe, as `overrides()` returns them and
 * `applyOverrides` takes them. A widget command maps to one chord in the key
 * grammar (`Alt+y`); an engine command (`chart:zoomIn`) to one chord or
 * several in the engine's code grammar (`Alt+KeyZ`). Null unbinds.
 */
export type KeymapOverrides = Readonly<Record<string, string | readonly string[] | null>>;
/** What `onChange` reports: the commands whose chord moved. */
export interface KeymapChange {
    readonly commands: readonly string[];
}
/** Where the widget keeps the user's chords in its storage. */
export declare const KEYMAP_KEY = "keymap";
/**
 * Canonical form of a chord (`'shift+alt+t'` -> `'Alt+Shift+t'`), or `''`
 * when the spec is not one. Letters are lower-cased and keep Shift; a symbol
 * or a digit drops it, because the character already says which key was
 * pressed with Shift held. Ctrl, Cmd and Meta all read as `Mod`.
 */
export declare function parseKeyCombo(spec: string): string;
/** The canonical chord an event stands for, or `''` for a bare modifier press. */
export declare function eventKeyCombo(e: KeyEventLike): string;
/**
 * How a chord is written: `'plus'` (`Ctrl+Shift+Z`, `Opt+T` on a Mac) or
 * `'symbols'`, as a Mac's own menus write it (`⌥ T`, `⌥ ⇧ R`), and with spaced
 * plus signs elsewhere (`Alt + T`).
 */
export type ChordStyle = 'plus' | 'symbols';
/** The widget option that picks the style its tips, lists and panels write chords in. */
export interface WidgetKeyOptions {
    /** Default `'plus'`. */
    chordStyle?: ChordStyle;
    /** The host's default chords by widget command (`{ redo: null }`); see `KeymapOptions.defaults`. Since 2.7.5. */
    keyDefaults?: KeymapOverrides;
    /** Unclaimed letters and digits open symbol and interval entry on the focused chart. Default true. */
    typingNavigation?: boolean;
    /**
     * What a typed interval commits. `'parsed'` keeps the parser's code (`1d`).
     * `'listed'` commits the code from `intervals` that bars the same way (`D`
     * for `1d`, `1h` for `60`), then an unlisted one `canSelectInterval`
     * accepts. Default `'parsed'`.
     */
    typedInterval?: 'parsed' | 'listed';
    /** Digits that open symbol entry instead of interval entry when typed on the chart. Default none. */
    typingSymbolKeys?: string;
}
/** A chord as a user reads it: `Ctrl+Shift+Z`, or `Cmd+Shift+Z` on a Mac; see `ChordStyle` for the other style. */
export declare function formatKeyCombo(combo: string, isMac?: boolean, style?: ChordStyle): string;
/**
 * The engine's code-based combo (`Alt+KeyV`, `Mod+Shift+KeyS`, `Equal`) in
 * this keymap's key-based form, so the two can be compared. Layout-specific
 * symbols are read as a US layout would produce them, which is what the
 * engine's own display does too.
 */
export declare function fromChartCombo(combo: string): string;
/** The slice of the engine's shortcut manager the keymap reads, and drives when the user rebinds. */
export interface ChartShortcutSource {
    list(): ShortcutListItem[];
    /** With `disable` and `resetBinding`, what makes the chart's commands rebindable from the keymap. */
    setBinding?(command: string, combo: string | string[]): boolean;
    disable?(command: string): void;
    resetBinding?(command: string): void;
}
export interface KeymapOptions {
    isMac?: boolean;
    /** The chart's shortcut manager, for conflict detection, the panel's Chart section and rebinding its commands. */
    chart?: ChartShortcutSource | null;
    /** Which scopes are active right now, narrowest first. Default: `['global']`. */
    scopes?: () => readonly KeyScope[];
    chordStyle?: ChordStyle | undefined;
    /**
     * The host's own chords by widget command, put in place of the built-in
     * ones as their defaults: `reset` returns to them, the panel does not mark
     * them changed and nothing is saved for them. Null unbinds. A saved user
     * chord still wins. Engine commands keep the chart's `shortcuts` option.
     * Since 2.7.5.
     */
    defaults?: KeymapOverrides | undefined;
}
/** One row of the shortcuts panel. */
export interface KeymapRow {
    label: string;
    /** The chord in force, key form; `''` while unbound. */
    combo: string;
    display: string;
    /** Label of the widget binding that takes this chart chord first. */
    shadowedBy?: string;
    /** The command a rebind names; absent for a binding registered without one. */
    command?: string;
    /** Whether a user may move it. Set with `command`. */
    rebindable?: boolean;
    /** The chord it resets to, key form. Set with `command`. */
    defaultCombo?: string;
    /** True when it differs from its default, so there is something to reset. */
    changed?: boolean;
}
export interface KeymapGroup {
    readonly group: string;
    readonly rows: ReadonlyArray<KeymapRow>;
}
export declare class Keymap {
    private readonly _isMac;
    private readonly _chordStyle;
    private readonly _chart;
    private _scopes;
    private readonly _defaults;
    private readonly _bindings;
    private readonly _byCombo;
    private readonly _conflictListeners;
    private readonly _changeListeners;
    /** The user's widget chords by command, kept for a command that registers later too. */
    private readonly _overrides;
    /** The user's engine chords by engine command, in the engine's grammar. */
    private readonly _chartOverrides;
    /** What each engine command had before the user touched it: a host's own bindings count as its default. */
    private _chartBaseline;
    private _capture;
    private _detach;
    /** The node `attach` listens on, which is what makes another keymap a neighbour. */
    private _target;
    private _nextId;
    constructor(opts?: KeymapOptions);
    get isMac(): boolean;
    /** Replace the scope resolver. */
    setScopes(fn: () => readonly KeyScope[]): void;
    activeScopes(): readonly KeyScope[];
    /**
     * Bind a chord. Returns a disposer. Throws on a chord the grammar cannot
     * read, or a command another live binding has, because a binding that can
     * never fire or never be told apart is a defect at the call site, not at
     * key time. A saved override for the command applies at once.
     */
    register(binding: string, action: KeyAction, scope?: KeyScope, opts?: KeyBindingOptions): () => void;
    /** The host's default for a widget command, else `combo`; a chord the grammar cannot read is ignored. */
    private _hostDefault;
    private _index;
    private _unindex;
    private _unregister;
    /** Widget against widget: a non-layered binding with an earlier one in its scope on its chord. */
    private _widgetConflicts;
    /** The collisions in force, as keys; null when nobody listens for new ones. */
    private _conflictKeys;
    /** Tell the conflict listeners about every collision that was not there before. */
    private _announce;
    /** Be told when a registration collides with an earlier one. */
    onConflict(fn: (c: KeyConflict) => void): () => void;
    /** Be told when the user's chords change: a rebind, a reset, or overrides applied. */
    onChange(fn: (e: KeymapChange) => void): () => void;
    private _emit;
    /**
     * Hand the next key presses to `fn` ahead of every binding, for a control
     * that records a chord. Each press is prevented and stopped outright, so no
     * binding, no open dialog's Escape and no chart shortcut sees it, and
     * another keymap attached to the same node claims nothing meanwhile; `fn`
     * returns false to let one through (Tab moving the focus). Returns the
     * release. A second capture replaces the first.
     */
    capture(fn: KeyAction): () => void;
    /** Whether a control is recording a chord right now. */
    get capturing(): boolean;
    /**
     * Resolve and run the binding for an event. True when a binding claimed it,
     * in which case the event has been prevented and stopped.
     */
    handle(e: KeyEventLike): boolean;
    /**
     * Listen on `target` in the capture phase, so a claimed chord never reaches
     * the engine's own listener on the document. Returns the detacher; a second
     * call replaces the first.
     */
    attach(target: {
        addEventListener(t: string, fn: EventListener, opts?: boolean): void;
        removeEventListener(t: string, fn: EventListener, opts?: boolean): void;
    }): () => void;
    list(): readonly KeyBinding[];
    /** Every collision in force: widget against widget, and widget against the engine's keymap. */
    conflicts(): readonly KeyConflict[];
    format(combo: string): string;
    private _use;
    private _chartEditable;
    private _chartUse;
    /** Who holds a key-form chord where a binding in `scope` would compete for it. */
    private _holders;
    /** Who holds any of these engine chords: another engine command, or a widget binding that claims first. */
    private _chartHolders;
    /**
     * The bindings that would compete with `combo` (key form) for a binding in
     * `scope`: widget bindings on it in that scope or one live at the same time
     * (`global`, `widget` and `chart` nest), and the engine's commands on it
     * unless the scope is `rail` or `overlay`. An unreadable chord has none.
     */
    conflictsFor(combo: string, scope?: KeyScope): KeyChordUse[];
    /**
     * The chord a command answers to now, in key form: `''` while it is
     * unbound, null for a command nothing registered. An engine command
     * (`chart:<command>`) reports its first chord.
     */
    chord(command: string): string | null;
    private _setWidget;
    private _chartNow;
    /**
     * What an engine command had before the keymap first changed it, recorded
     * at that moment: a host's own binding is its default, not the engine's.
     */
    private _base;
    private _setChart;
    /** An engine command that gave chords up to a replace keeps the rest, or is unbound. */
    private _dropChart;
    /** A widget binding that gave its chord up to a replace is left unbound. */
    private _dropWidget;
    /**
     * Move a command to another chord, or unbind it with null. A widget command
     * takes one chord in the key grammar; an engine command (`chart:<command>`)
     * one or several in the engine's code grammar, as `eventToCombo` gives
     * them. A chord the browser keeps is refused, and so is one another binding
     * holds, unless `replace` is set and every holder is rebindable: each then
     * gives the chord up and is left without it.
     */
    rebind(command: string, combo: string | readonly string[] | null, opts?: {
        replace?: boolean;
    }): KeyRebindResult;
    /**
     * Put a command back on its default chord. The default may have been taken
     * meanwhile by a binding of the same kind (widget or chart); that is refused
     * as `taken` unless `replace` is set, as with `rebind`. A command nothing
     * registered yet just forgets its saved chord.
     */
    reset(command: string, opts?: {
        replace?: boolean;
    }): KeyRebindResult;
    /** Every command back on its default chord, including those not registered yet. */
    resetAll(): void;
    private _clearAll;
    private _rebind;
    private _rebindChart;
    /** The user's chords, JSON-safe: what a host saves and hands back to `applyOverrides`. */
    overrides(): Record<string, string | string[] | null>;
    /**
     * Make `overrides` the user's chords: every command it leaves out goes back
     * to its default, and each one it names moves (null unbinds). Written for a
     * saved record, so it reads anything: an entry that does not parse, is
     * reserved, or names a fixed binding is dropped, and one for a command
     * nothing registered yet is kept for when it does. Collisions a saved chord
     * makes are reported through `onConflict`, as a registration's are.
     */
    applyOverrides(overrides: unknown): void;
    /** The chord an engine command resets to, key form. */
    private _chartDefault;
    /**
     * The bindings as the shortcuts panel shows them: the widget's own groups,
     * then the engine's chart commands, with any chord the widget claims first
     * marked as shadowed. An engine command the user unbound stays listed, so
     * it can be reset.
     */
    describe(): KeymapGroup[];
    destroy(): void;
}
/**
 * A chord as the keymap shows it, in the form aria-keyshortcuts takes
 * (Ctrl+Shift+Z is Control+Shift+Z, Cmd+D is Meta+D, Del is Delete): a menu
 * row shows the chord beside its name and carries it as its shortcut, so the
 * chord is not read as part of the name.
 */
export declare function ariaKeys(chord: string): string;
/**
 * The chord a command answers to as a user reads it, for a tip or a menu row,
 * so a chord the user moved is shown where it went. `fallback` stands in
 * when nothing registered the command (chrome mounted over a host's own
 * keymap); an unbound command shows none. Internal: the tier entry does not
 * export it.
 */
export declare function commandChord(km: Keymap, command: string, fallback?: string): string | undefined;
export interface ShortcutsPanelOptions {
    /**
     * Rows a user may change carry Change and Reset, and the panel a Reset all.
     * Default true, unless the widget was built with `shortcutsEditor: false`;
     * false lists the chords only.
     */
    edit?: boolean;
}
/** Mark a keymap as list-only for the panel's default. Internal: the tier entry does not export it. */
export declare function markListOnly(keymap: object): void;
/** The panel and its editing controls, fetched when it first opens. Internal. */
export declare const shortcutsPart: import("./lazy.js").LazyPart<typeof import("./keymap-editor.js")>;
/**
 * The shortcuts panel: every group from `keymap.describe()`, two columns,
 * closed by Escape or its button, with the editing controls unless `edit` is
 * false. Returns the closer. The panel loads on first use (since 2.5.10), so
 * the first one opens once it has arrived, unless the closer ran or the user
 * moved on before then (lazy.ts); a panel that cannot load says so in a toast.
 */
export declare function openShortcutsPanel(ctx: WidgetContext, opts?: ShortcutsPanelOptions): () => void;
