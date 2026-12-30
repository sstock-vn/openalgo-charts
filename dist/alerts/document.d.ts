import type { Alert, AlertsDocument } from './types.js';
/** Runtime validation deliberately leaves the opaque host payload alone. */
export declare function validateAlert(alert: Alert): void;
/** Detached configuration, retaining the runtime payload's identity. */
export declare function copyAlert(alert: Alert): Alert;
/** Validate and detach a version-1 document, or migrate a legacy bare list. */
export declare function parseAlertsDocument(input: unknown): AlertsDocument;
