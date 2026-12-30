export type ShortcutScope = 'hover' | 'global';
export type ShortcutPreset = 'default' | 'alt';
export interface KeymapEntry {
    command: string;
    label: string;
    /** Canonical combos that trigger this command. */
    combos: string[];
}
export interface CustomShortcut {
    command: string;
    label?: string;
    combos: string | string[];
    onTrigger: () => void;
}
export interface ShortcutManagerOptions {
    preset?: ShortcutPreset;
    /** Rebind (`string`/`string[]`) or unbind (`null`) a command, still listed. */
    overrides?: Record<string, string | string[] | null>;
    /** Commands to unbind entirely (still listed in `list()`). */
    disabledCommands?: string[];
    customShortcuts?: CustomShortcut[];
    /** `hover` fires while the pointer is over the chart (or it is focused); `global` always. */
    scope?: ShortcutScope;
    /** Persist rebinds/preset to localStorage. */
    persist?: boolean;
    storageKey?: string;
    /** Force platform (⌘ vs Ctrl). Auto-detected when omitted. */
    isMac?: boolean;
}
export interface ShortcutTriggerEvent {
    command: string;
    combo: string;
    isCustom: boolean;
}
interface KeyLike {
    code?: string | undefined;
    key?: string;
    ctrlKey?: boolean | undefined;
    metaKey?: boolean | undefined;
    altKey?: boolean | undefined;
    shiftKey?: boolean | undefined;
}
/** Internal: the chart's key hints read it too. Not part of the package's API. */
export declare function detectMac(): boolean;
/** Parse a combo string into ordered modifiers + a key code, or null if invalid. */
export declare function parseCombo(combo: string): {
    mods: string[];
    key: string;
} | null;
/** Canonical form of a combo (ordered modifiers), or `''` when invalid. */
export declare function normalizeCombo(combo: string): string;
export declare function isValidCombo(combo: string): boolean;
/** Platform-aware display string, e.g. `Alt+KeyR` -> `⌥ R` (mac) or `Alt + R`. */
export declare function formatCombo(combo: string, isMac?: boolean): string;
/** Build a canonical combo from a keyboard event (`Mod` = ⌘ on mac, Ctrl elsewhere). */
export declare function eventToCombo(e: KeyLike, isMac?: boolean): string;
export declare function isReservedCombo(combo: string): boolean;
/** The built-in commands and their default bindings. */
export declare const DEFAULT_KEYMAP: KeymapEntry[];
/** Alternate preset - overrides a few default bindings. */
export declare const ALT_PRESET: Record<string, string[]>;
/** The set of built-in command ids (everything in DEFAULT_KEYMAP). */
export declare const BUILTIN_COMMANDS: ReadonlySet<string>;
export interface ShortcutListItem {
    command: string;
    label: string;
    combos: string[];
    isCustom: boolean;
    isDisabled: boolean;
}
export declare class ShortcutManager {
    scope: ShortcutScope;
    private readonly _isMac;
    private readonly _persist;
    private readonly _storageKey;
    private _preset;
    private _overrides;
    private _disabled;
    private readonly _custom;
    private _entries;
    private _reverse;
    private readonly _listeners;
    private readonly _changes;
    constructor(options?: ShortcutManagerOptions);
    private _presetCombos;
    private _effectiveCombos;
    private _rebuild;
    /** The first chord of each bound command, as `formatCombo` writes it, but that the `=` key reads "+": it zooms in. */
    hints(): Record<string, string>;
    /** Resolve a keyboard event to a command id (or null). */
    resolve(event: KeyLike): string | null;
    /** Resolve a combo string to a command id (or null). */
    handleKey(combo: string): string | null;
    /** Run a custom command's handler (built-ins are executed by the chart). */
    runCustom(command: string): boolean;
    emitTrigger(command: string, combo?: string): void;
    on(cb: (e: ShortcutTriggerEvent) => void): () => void;
    /**
     * Called after every change to the keymap (a binding set, disabled or reset,
     * a preset, a custom shortcut), so a hint drawn from it can follow. Returns
     * the unsubscriber.
     */
    onChange(fn: () => void): () => void;
    setBinding(command: string, combo: string | string[]): boolean;
    disable(command: string): void;
    resetBinding(command: string): void;
    resetAll(): void;
    setPreset(preset: ShortcutPreset): void;
    addCustom(shortcut: CustomShortcut): void;
    list(): ShortcutListItem[];
    state(): {
        preset: ShortcutPreset;
        overrides: Record<string, string[]>;
        disabled: string[];
    };
    private _after;
    private _save;
    private _load;
    /** True when a key event targets a text field and should be ignored. */
    static shouldIgnore(target: unknown): boolean;
}
export {};
