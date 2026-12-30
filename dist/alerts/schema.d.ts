import type { IndicatorInput } from '../model/indicator-registry.js';
import type { AlertCondition, AlertSource } from './types.js';
/** Shared editor fields in source units. Drawing bands own their bounds. */
export declare function alertSettingsSchema(source: AlertSource, condition?: AlertCondition): readonly IndicatorInput[];
