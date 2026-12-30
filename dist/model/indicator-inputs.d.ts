import type { IndicatorInput, IndicatorSettings } from './indicator-registry.js';
/** Validate new native kinds without changing established descriptor contracts. */
export declare function validateIndicatorInputs(inputs: readonly IndicatorInput[], settings: Readonly<IndicatorSettings>): void;
