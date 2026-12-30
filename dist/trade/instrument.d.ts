import type { Instrument } from '../index.js';
import type { OrderConstraints } from './validation.js';
/** Use the adapter's quantity grid directly; this function never converts units or places orders. */
export declare function orderConstraintsForInstrument(instrument: Instrument): OrderConstraints;
