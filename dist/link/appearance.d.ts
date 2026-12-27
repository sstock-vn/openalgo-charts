/** Visual settings use the chart-settings wire format without its data or trading fields. */
export type LinkAppearanceValues = Record<string, string | number | boolean>;
/** The host owns reading and applying settings so linking needs no chart class or DOM. */
export interface LinkAppearanceAdapter {
    read(): Readonly<LinkAppearanceValues>;
    apply(values: Readonly<LinkAppearanceValues>): void;
}
/** Retain supported appearance fields, excluding instrument text, data, navigation and trades. */
export declare function filterLinkAppearance(values: Readonly<Partial<LinkAppearanceValues>>): LinkAppearanceValues;
