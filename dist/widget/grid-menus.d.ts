import { type GridBarHost } from './grid-bar.js';
/**
 * The layout picker: one row of tiles per chart count, the current layout
 * checked. Left and Right walk the tiles in order, Up and Down move between
 * rows at the same place, Home and End go to either end.
 */
export declare function openLayoutPicker(host: GridBarHost, anchor: HTMLElement): () => void;
/**
 * The link menu for the active chart: which group it is in, a new group,
 * a name for the group, and the group's channels. Toggles leave the menu
 * open, so a user linking three channels opens it once.
 */
export declare function openLinkMenu(host: GridBarHost, anchor: HTMLElement): () => void;
/** Download or copy one image of every chart; greyed with the reason while the grid shows one chart. */
export declare function openCaptureMenu(host: GridBarHost, anchor: HTMLElement): () => void;
