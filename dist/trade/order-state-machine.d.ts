/**
 * Order state machine (ARCHITECTURE.md §9.5). Explicit client-side states with
 * a guarded transition table: no optimistic guesswork. Pure and fully testable.
 *
 *   pending_place -ack-> working -fill-> filled
 *                 -reject-> rejected
 *   working/partial -reject-> rejected     (the broker refusing one it accepted)
 *   working/partial -submitModify-> modify_pending -ack-> working / -reject-> working
 *   working/partial -submitCancel-> cancel_pending -cancelled-> cancelled / -reject-> working
 *   any non-terminal -reconnectAbsent-> stale
 */
export type ClientOrderState = 'pending_place' | 'working' | 'partial' | 'filled' | 'modify_pending' | 'cancel_pending' | 'rejected' | 'cancelled' | 'stale';
export type OrderEvent = 'ack' | 'partialFill' | 'fill' | 'reject' | 'submitModify' | 'submitCancel' | 'cancelled' | 'reconnectAbsent';
export declare function isTerminal(state: ClientOrderState): boolean;
/** Whether `event` is allowed from `state`. */
export declare function canTransition(state: ClientOrderState, event: OrderEvent): boolean;
/** Apply `event`; returns the next state, or the same state if the event is invalid. */
export declare function transition(state: ClientOrderState, event: OrderEvent): ClientOrderState;
