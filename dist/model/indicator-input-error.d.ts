/**
 * A descriptor or input validator can report a condition the user can fix.
 * Calculation failures also surface on the instance's data status, allowing
 * the host to display the reason while other studies continue drawing.
 */
export declare class IndicatorInputError extends Error {
    constructor(message: string);
}
