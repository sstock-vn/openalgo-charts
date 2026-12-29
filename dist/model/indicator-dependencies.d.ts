import type { IndicatorDescriptor, IndicatorSettings, IndicatorStudySource } from './indicator-registry.js';
/** A proposed chart state. Input order is display order, not calculation order. */
export interface IndicatorDependencyNode {
    id: string;
    descriptor: IndicatorDescriptor;
    settings: Readonly<IndicatorSettings>;
}
interface IndicatorDependencyEdge {
    inputKey: string;
    source: IndicatorStudySource;
    /** False retains a reference to a producer that is not currently attached. */
    available: boolean;
}
interface IndicatorDependencyPlan {
    order: readonly string[];
    dependencies: ReadonlyMap<string, readonly IndicatorDependencyEdge[]>;
}
/**
 * Copy ordinary enumerable settings and detach direct study references. Other
 * application values retain their ordinary shallow-copy semantics. Accessors
 * are rejected without executing them. Returned references remain mutable.
 */
export declare function cloneIndicatorSettings(settings: Readonly<IndicatorSettings>): IndicatorSettings;
/**
 * Validate a complete proposed graph before the caller mutates chart state.
 * Only opted-in source inputs create edges. Missing producers stay unavailable;
 * known producers must expose the selected scalar plot. Among ready nodes,
 * display order breaks ties. Neither nodes nor accepted settings are mutated.
 */
export declare function planIndicatorDependencies(nodes: readonly IndicatorDependencyNode[]): IndicatorDependencyPlan;
export {};
