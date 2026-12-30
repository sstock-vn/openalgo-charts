import { type AlertSource } from '../../index.js';
import type { WidgetContext } from '../context.js';
import type { FormControl } from '../form.js';
/** Resolve stable identities without replacing a removed selection with another object. */
export declare function alertSourceFields(ctx: WidgetContext, draft: Record<string, unknown>): {
    source: AlertSource;
    controls: FormControl[];
    reason?: string | undefined;
    hint?: string | undefined;
};
