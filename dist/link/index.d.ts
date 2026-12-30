/**
 * Chart linking: a grid of charts driven as one workspace. Part of the base
 * tier (it is a few hundred bytes and every multi-chart layout wants it), so
 * these names are re-exported from '@sstock/charts'.
 */
export { LinkGroup, createLinkGroup } from './group.js';
export type { LinkChart, LinkOptions, LinkMemberOptions, ResolvedLinkOptions } from './group.js';
export { followerIndex, followerRange } from './align.js';
export type { LinkDataLayer, LinkMissingPolicy } from './align.js';
export { LinkCrosshair, LINK_CROSSHAIR_ALPHA } from './crosshair.js';
export { filterLinkAppearance } from './appearance.js';
export type { LinkAppearanceAdapter, LinkAppearanceValues } from './appearance.js';
export type { LinkDrawingsAdapter } from './drawings.js';
