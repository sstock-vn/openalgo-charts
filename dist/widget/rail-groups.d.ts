/** The drawing rail's default groups: which tools it offers, in what order. */
export interface RailGroupItem {
    head?: string;
    tool?: string;
}
export interface RailGroup {
    id?: string;
    title?: string;
    items?: RailGroupItem[];
    sep?: boolean;
    /** The group's list width in CSS pixels, over `RailFlyoutStyle.maxWidth`. Since 2.7.5. */
    width?: number;
}
/**
 * Rail groups. Only registered tools are shown, so a build that predates a
 * tool leaves a gap rather than a dead row. Names come from the descriptors,
 * not from here: the rail cannot spell a tool differently from the registry.
 */
export declare const RAIL_GROUPS: readonly RailGroup[];
