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
export const RAIL_GROUPS: readonly RailGroup[] = [
  {
    id: 'lines',
    title: 'Lines',
    items: [
      { head: 'Lines' },
      { tool: 'trend-line' },
      { tool: 'ray' },
      { tool: 'extended-line' },
      { tool: 'arrow' },
      { tool: 'info-line' },
      { tool: 'trend-angle' },
      { head: 'Horizontal and vertical' },
      { tool: 'horizontal-line' },
      { tool: 'horizontal-ray' },
      { tool: 'vertical-line' },
      { tool: 'cross-line' },
    ],
  },
  {
    id: 'channels',
    title: 'Channels',
    items: [
      { head: 'Channels' },
      { tool: 'parallel-channel' },
      { tool: 'fib-channel' },
      { tool: 'disjoint-channel' },
      { tool: 'flat-top-bottom' },
      { tool: 'regression-channel' },
      { head: 'Pitchforks' },
      { tool: 'pitchfork' },
      { tool: 'schiff-pitchfork' },
      { tool: 'modified-schiff-pitchfork' },
      { tool: 'inside-pitchfork' },
      { tool: 'pitchfan' },
    ],
  },
  {
    id: 'fib',
    title: 'Fibonacci and Gann',
    items: [
      { head: 'Fibonacci' },
      { tool: 'fib-retracement' },
      { tool: 'fib-extension' },
      { tool: 'fib-time-zone' },
      { tool: 'fib-fan' },
      { tool: 'fib-extension-two-point' },
      { tool: 'fib-speed-resistance-fan' },
      { tool: 'trend-fib-time' },
      { tool: 'fib-circles' },
      { tool: 'fib-speed-resistance-arcs' },
      { tool: 'fib-wedge' },
      { tool: 'fib-spiral' },
      { head: 'Gann' },
      { tool: 'gann-fan' },
      { tool: 'gann-box' },
      { tool: 'gann-square' },
      { tool: 'gann-square-fixed' },
    ],
  },
  { sep: true },
  {
    id: 'shapes',
    title: 'Shapes',
    items: [
      { head: 'Shapes' },
      { tool: 'rectangle' },
      { tool: 'rotated-rectangle' },
      { tool: 'ellipse' },
      { tool: 'circle' },
      { tool: 'triangle' },
      { head: 'Paths' },
      { tool: 'path' },
      { tool: 'polyline' },
      { tool: 'arc' },
      { tool: 'curve' },
      { tool: 'double-curve' },
    ],
  },
  { id: 'cycles', title: 'Cycles', items: [{ head: 'Cycles' }, { tool: 'cyclic-lines' }, { tool: 'time-cycles' }, { tool: 'sine-line' }] },
  {
    id: 'patterns',
    title: 'Patterns',
    items: [
      { head: 'Patterns' },
      { tool: 'xabcd-pattern' },
      { tool: 'abcd-pattern' },
      { tool: 'head-shoulders' },
      { tool: 'triangle-pattern' },
      { tool: 'three-drives' },
      { head: 'Elliott waves' },
      { tool: 'elliott-impulse' },
      { tool: 'elliott-correction' },
      { tool: 'elliott-triangle' },
      { tool: 'elliott-double-combo' },
      { tool: 'elliott-triple-combo' },
      { head: 'Harmonic patterns' },
      { tool: 'gartley' },
      { tool: 'bat' },
      { tool: 'butterfly' },
      { tool: 'crab' },
      { tool: 'shark' },
      { tool: 'cypher' },
    ],
  },
  {
    id: 'geometry',
    title: 'Geometric studies',
    items: [
      { head: 'Geometric studies' },
      { tool: 'sonic' },
      { tool: 'supersonic' },
      { tool: 'golden-sonic' },
      { tool: 'golden-supersonic' },
      { tool: 'dedekind-tessellation' },
    ],
  },
  {
    id: 'marks',
    title: 'Arrows and marks',
    items: [
      { head: 'Arrows' },
      { tool: 'arrow-up' },
      { tool: 'arrow-down' },
      { tool: 'arrow-left' },
      { tool: 'arrow-right' },
      { tool: 'arrow-marker' },
      { head: 'Marks' },
      { tool: 'flag-mark' },
      { tool: 'icon-stamp' },
      { tool: 'price-label' },
      { tool: 'signpost' },
    ],
  },
  { sep: true },
  {
    id: 'forecast',
    title: 'Forecasting',
    items: [{ head: 'Forecasting' }, { tool: 'long-position' }, { tool: 'short-position' }, { tool: 'forecast' }, { tool: 'projection' }],
  },
  { id: 'analysis', title: 'Volume studies', items: [{ head: 'Volume studies' }, { tool: 'anchored-vwap' }, { tool: 'fixed-range-volume-profile' }] },
  { id: 'measure', title: 'Measurers', items: [{ head: 'Measurers' }, { tool: 'price-range' }, { tool: 'date-range' }, { tool: 'measure' }] },
  { sep: true },
  {
    id: 'text',
    title: 'Text and notes',
    items: [
      { head: 'Text and notes' },
      { tool: 'text' },
      { tool: 'anchored-text' },
      { tool: 'note' },
      { tool: 'callout' },
      { tool: 'balloon' },
      { tool: 'comment' },
      { tool: 'price-note' },
      { tool: 'table' },
      { head: 'Brushes' },
      { tool: 'brush' },
      { tool: 'highlighter' },
    ],
  },
];
