/**
 * The reader for a descriptor's `activeWhen` and `visibleWhen`.
 *
 * It lives in the widget tier rather than beside the types in the base: the
 * calculation never consults a condition, so a host that only draws studies
 * should not carry the reader. A host with its own form imports it from here,
 * which is what the reference host does, so both forms answer alike.
 */
import type { IndicatorInputCondition, IndicatorInputPresentation } from '../index.js';
/** Whether one input is shown and can be edited, given the current settings. */
export interface InputState {
    /** False while `visibleWhen` fails, or an input it reads is hidden. */
    visible: boolean;
    /** False while `activeWhen` fails, or an input it reads is hidden or inactive. */
    active: boolean;
    /** The keys `activeWhen` reads, in the order it names them, for a reason naming them. */
    dependsOn: readonly string[];
}
type Values = Readonly<Record<string, unknown>>;
/**
 * Whether `condition` holds for `values`. Only own settings are read, so an
 * inherited name such as `constructor` never satisfies one. A shape it cannot
 * read holds, so a malformed descriptor never locks a user out of an input.
 */
export declare function inputConditionMet(condition: IndicatorInputCondition | undefined, values: Values): boolean;
/**
 * The state of every input in `inputs`, keyed by input key.
 *
 * An input a condition reads counts for its own state as well as its value: a
 * control hidden behind a switch cannot also be what shows a third, and one
 * nobody can edit cannot be what enables another. A colour pair writes its
 * switch and its two colours under keys of their own, given on the input
 * (`enabled`, `up`, `down`) or under `pair` as a form control carries them,
 * and a condition reading any of those reads the pair. A key outside `inputs`
 * (a setting on another tab) is decided by its value alone, and so is a key
 * met again while it is being decided, so a cycle in a descriptor ends.
 */
export declare function inputStates(inputs: readonly (IndicatorInputPresentation & {
    key: string;
    enabled?: {
        key: string;
    };
    up?: {
        key: string;
    };
    down?: {
        key: string;
    };
    pair?: {
        enabled?: {
            key: string;
        } | undefined;
        up?: {
            key: string;
        };
        down?: {
            key: string;
        };
    } | undefined;
})[], values: Values): Map<string, InputState>;
export {};
