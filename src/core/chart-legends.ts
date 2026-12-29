/**
 * The chart's legend rows: stacking them per pane, the pane controls a study
 * pane's first row carries, the offsets that keep study rows clear of a
 * host's own readout, the study count toggle, and what a press on a legend
 * button does.
 *
 * Its own module because the toggle, the row it is reserved at and the offset
 * study rows start from belong to these methods alone. The chart reaches it
 * through `Chart._legendStack`, and it reaches the chart through
 * `LegendsHost`. `Chart._handleLegendAction` stays as a delegate because the
 * pointer release and tests route a press through it by name, and the public
 * status-line, collapse and icon-size setters stay on Chart with their bodies.
 * Members the chart calls are public on this internal class; no entry point
 * exports the class and the chart holds it in a private field, so none of it
 * reaches the published declarations.
 */
import { InvalidationLevel } from './invalidate-mask';
import type { Chart } from './chart';
import type { ChartOptions } from './chart-types';
import { paneLegendRowHeight, type PaneLegend, type PaneLegendAction } from '../primitives/pane-legend';
import { axisFitted, IndicatorLegendToggle, INDICATOR_LEGEND_TOGGLE, PaneControls, type PaneControlsState } from '../primitives/pane-controls';
import type { PriceAxisSlot } from '../model/price-axis-layout';
import type { PrimitiveHit } from '../primitives/primitive';

/** PaneLegend's own defaults, restated so a pane can be reset to them. */
export const DEFAULT_LEGEND_TOP = 6;
const DEFAULT_LEGEND_LEFT = 8;
/** The controls the first study row of a lower pane carries for the pane itself. */
const PANE_ACTIONS: readonly PaneLegendAction[] = ['up', 'down', 'collapse', 'maximize'];

/** A study row's own actions, with the pane's controls before close when the row leads its pane. */
function leadActions(actions: readonly PaneLegendAction[] = [], lead: boolean): PaneLegendAction[] {
  const own = actions.filter((action) => !PANE_ACTIONS.includes(action));
  if (lead) own.splice(own.includes('close') ? own.indexOf('close') : own.length, 0, ...PANE_ACTIONS);
  return own;
}

/**
 * The slice of the chart the legend rows read and drive. The chart itself is
 * the host: each member carries the name and the type of the chart's own, so
 * the moved code reads as it did in chart.ts, and a member the chart renames
 * or retypes fails to compile here.
 */
export interface LegendsHost {
  readonly _panes: Chart['_panes'];
  readonly _primaryPane: Chart['_primaryPane'];
  readonly _indicators: Chart['_indicators'];
  readonly _legends: Chart['_legends'];
  readonly _studyLegends: Chart['_studyLegends'];
  readonly _legendActions: Chart['_legendActions'];
  readonly _collapsed: Chart['_collapsed'];
  readonly _axisChrome: Chart['_axisChrome'];
  readonly _navigation: Chart['_navigation'];
  readonly _movablePrimaryPane: Chart['_movablePrimaryPane'];
  readonly _indicatorLegendCollapsed: Chart['_indicatorLegendCollapsed'];
  readonly _legendIconSize: Chart['_legendIconSize'];
  readonly _leftAxisWidth: Chart['_leftAxisWidth'];
  readonly _timeNav: Chart['_timeNav'];
  /** The chart's other collaborators, whose methods this code calls directly. */
  readonly _primitives: Chart['_primitives'];
  readonly _layout: Chart['_layout'];
  _primaryIndex: Chart['_primaryIndex'];
  _runShortcut: Chart['_runShortcut'];
  addPrimitive: Chart['addPrimitive'];
  removePrimitive: Chart['removePrimitive'];
  setIndicatorLegendCollapsed: Chart['setIndicatorLegendCollapsed'];
  removeIndicator: Chart['removeIndicator'];
  removePane: Chart['removePane'];
  setPriceAxisAutoFit: Chart['setPriceAxisAutoFit'];
  setPriceAxisOptions: Chart['setPriceAxisOptions'];
  movePane: Chart['movePane'];
  setPaneCollapsed: Chart['setPaneCollapsed'];
  paneCollapsed: Chart['paneCollapsed'];
  maximizePane: Chart['maximizePane'];
  invalidate: Chart['invalidate'];
  on: Chart['on'];
  _emit: Chart['_emit'];
}

export class ChartLegends {
  private readonly _host: LegendsHost;
  private _indicatorLegendToggle: IndicatorLegendToggle | null = null;
  private _indicatorLegendRow = 0;
  /** The buttons of the pane under the pointer; made the first time a pane is pointed at. */
  private _controls: PaneControls | null = null;
  private _corner = false;
  /** The pointer is over the pane holding `_controls`, or over this axis of it. */
  private _pointed = false;
  private _pointedAxis: PriceAxisSlot | null = null;
  /** Where indicator legend rows start inside a pane (see `legendOffset`). */
  public readonly _legendOffset: { top: number; left: number } = { top: 6, left: 8 };
  /** Whether the fold row is drawn, and the host's wording of it (`indicatorLegendToggle`, `indicatorLegendLabel`). */
  private _foldRow = true;
  private _foldLabel: ((count: number) => string) | undefined;
  /** No legend row paints: a measure is live under `legendHiddenWhileMeasuring`. Panes read it on every frame. */
  public _hidden = false;

  /** The construction options this stack owns, read once from the chart's constructor. */
  public _configure(
    options: Pick<ChartOptions, 'legendOffset' | 'indicatorLegendToggle' | 'indicatorLegendLabel' | 'legendHiddenWhileMeasuring' | 'paneControls'>,
  ): void {
    // The bus goes with the chart, so the subscription needs no disposer of its own.
    if (options.legendHiddenWhileMeasuring === true) {
      this._host.on('draw:measure', (p: { active?: boolean }) => {
        this._hidden = p.active === true;
        this._host.invalidate((m) => m.invalidateGlobal(InvalidationLevel.Light));
      });
    }
    if (options.legendOffset?.top !== undefined) this._legendOffset.top = options.legendOffset.top;
    if (options.legendOffset?.left !== undefined) this._legendOffset.left = options.legendOffset.left;
    this._corner = options.paneControls === 'corner';
    this._foldRow = options.indicatorLegendToggle !== false;
    this._foldLabel = typeof options.indicatorLegendLabel === 'function' ? options.indicatorLegendLabel : undefined;
  }

  public constructor(host: LegendsHost) {
    this._host = host;
  }

  public _syncLegendPanes(): void {
    for (const entry of this._host._legends) entry.paneIndex = this._host._panes.findIndex((pane) => pane.hasPrimitive(entry.legend));
    this._restackLegends();
  }

  /**
   * Renumber legend rows per pane in insertion order, so removing one closes
   * the gap instead of leaving a hole where it used to sit.
   */
  public _restackLegends(): void {
    const rowByPane = new Map<number, number>();
    const top = this._host._primitives._priceCornerIndex(),
      count = this._host._indicators.length;
    const folding = count > 0 && this._foldRow;
    const leads = new Map<number, PaneLegend>();
    for (const { legend, paneIndex } of this._host._legends)
      if (this._host._studyLegends.has(legend) && !leads.has(paneIndex)) leads.set(paneIndex, legend);
    // A study pane's first study row carries the pane controls, open or folded,
    // whether a removal, a move or a host row above it made it first, and no
    // other study row does. The price pane's rows never do, in any slot: its
    // rows are on-chart studies, and a row's controls would read as moving or
    // folding that study. On a strip its collapse control is the only way
    // back: the row goes first, above any row the host placed there, and
    // compact rows leave it showing. A strip is one row tall, so a row below
    // it neither draws nor answers the pointer: it would start inside the
    // strip's lower inset.
    const strip = (entry: { legend: PaneLegend; paneIndex: number }): boolean =>
      leads.get(entry.paneIndex) === entry.legend && this._host._layout._collapsedShown(entry.paneIndex);
    // A row offers only what its study's policy lets the user do: no close
    // button on a study the user may not remove, no gear on one they may not
    // configure. The pane controls act on the pane and stay.
    const policies = new Map(this._host._indicators.map((study) => [study.legend(), study.policy()]));
    let reserved = false;
    for (const entry of [...this._host._legends.filter(strip), ...this._host._legends.filter((entry) => !strip(entry))]) {
      let row = rowByPane.get(entry.paneIndex) ?? 0;
      const owned = this._host._studyLegends.has(entry.legend);
      const folded = owned && this._host._indicatorLegendCollapsed && !strip(entry);
      entry.legend.setSuppressed(folded || (row > 0 && this._host._layout._collapsedShown(entry.paneIndex)));
      // A host that turned the fold row off gets no row reserved for it.
      if (folding && entry.paneIndex === top && owned && !reserved) {
        this._indicatorLegendRow = row++;
        reserved = true;
      }
      // A host row left behind on a removed pane is at -1 and has no pane, which the set never holds.
      const pane = this._host._panes[entry.paneIndex];
      const collapsed = (this._host._collapsed as { has(value: typeof pane): boolean }).has(pane);
      if (owned) {
        // A host that rewrote the row since (`legend().setOptions({ actions })`) keeps what it wrote.
        const kept = this._host._legendActions.get(entry.legend),
          shown = entry.legend.options().actions;
        const base = kept === undefined || kept[1] !== shown ? (shown ?? []) : kept[0],
          policy = policies.get(entry.legend);
        const allowed = base.filter(
          (action) => !(action === 'close' && policy?.removable === false) && !(action === 'settings' && policy?.configurable === false),
        );
        const actions = leadActions(
          allowed,
          !this._corner && pane !== undefined && pane !== this._host._primaryPane && leads.get(entry.paneIndex) === entry.legend,
        );
        entry.legend.setOptions({ row, collapsed, actions });
        this._host._legendActions.set(entry.legend, [base, actions]);
      } else entry.legend.setOptions({ row });
      rowByPane.set(entry.paneIndex, row + (!folded && entry.legend.options().visible !== false ? 1 : 0));
    }
    if (!reserved) this._indicatorLegendRow = rowByPane.get(top) ?? 0;
    if (folding && this._indicatorLegendToggle === null) {
      this._indicatorLegendToggle = new IndicatorLegendToggle();
      this._host.addPrimitive(this._indicatorLegendToggle, { anchor: 'primary-pane' });
    } else if (!folding && this._indicatorLegendToggle !== null) {
      const toggle = this._indicatorLegendToggle;
      this._indicatorLegendToggle = null;
      this._host.removePrimitive(toggle);
    }
    this._syncLegendOffsets();
  }

  /**
   * Apply `legendOffset` to the price pane wherever it sits, and to the pane
   * maximized over it while it is hidden, rather than to a fixed index.
   *
   * The offset describes the corner a host covers with its own readout of the
   * price: a symbol line, an OHLC row. That readout belongs to the price pane,
   * so it moves with it when the pane is moved below its studies. Maximizing a
   * study pane hides the price pane, and the maximized pane then renders in
   * the corner the host overlay covers; pinning the offset to one index left
   * it drawing its legend straight through the host's readout.
   *
   * Host-added legend rows are left alone: the host positions its own.
   */
  private _syncLegendOffsets(): void {
    const corner = this._host._primitives._priceCornerIndex(),
      primary = this._host._primaryIndex();
    const height = paneLegendRowHeight({ iconSize: this._host._legendIconSize });
    const defaultToggleTop = this._legendOffset.top + this._indicatorLegendRow * height;
    let toggleTop = defaultToggleTop;
    for (const entry of this._host._legends) {
      const options = entry.legend.options();
      if (
        this._host._studyLegends.has(entry.legend) ||
        entry.paneIndex !== corner ||
        options.visible === false ||
        (options.row ?? 0) >= this._indicatorLegendRow
      )
        continue;
      toggleTop = Math.max(toggleTop, (options.top ?? DEFAULT_LEGEND_TOP) + ((options.row ?? 0) + 1) * paneLegendRowHeight(options));
    }
    for (const entry of this._host._legends) {
      if (!this._host._studyLegends.has(entry.legend)) continue;
      const covered = entry.paneIndex === corner || entry.paneIndex === primary;
      entry.legend.setOptions(
        covered
          ? { top: this._legendOffset.top + (this._indicatorLegendToggle ? toggleTop - defaultToggleTop : 0), left: this._legendOffset.left }
          : { top: DEFAULT_LEGEND_TOP, left: DEFAULT_LEGEND_LEFT },
      );
    }
    this._indicatorLegendToggle?.setOptions({
      count: this._host._indicators.length,
      collapsed: this._host._indicatorLegendCollapsed,
      left: this._legendOffset.left,
      top: toggleTop,
      height,
      label: this._foldLabel,
    });
  }

  /**
   * Route a pane-legend button press. Ids look like `indicator:<instanceId>::close`.
   * Returns true when the id was ours and was handled.
   */
  public _handleLegendAction(externalId: string): boolean {
    if (externalId === INDICATOR_LEGEND_TOGGLE) {
      this._host.setIndicatorLegendCollapsed(!this._host._indicatorLegendCollapsed);
      return true;
    }
    const sep = externalId.lastIndexOf('::');
    if (sep < 0) return false;
    const action = externalId.slice(sep + 2);
    if (this._controls !== null && /^(?:pane|axis):\d+$/.test(externalId.slice(0, sep))) {
      this._runControl(action);
      return true;
    }
    // Navigator buttons run the same commands the keyboard does, so the two
    // paths can never drift apart.
    if (this._host._timeNav !== null && externalId.startsWith(`${this._host._timeNav.options().id}::`)) {
      if (this._host._runShortcut(action)) {
        this._host.invalidate((m) => m.invalidateGlobal(InvalidationLevel.Full));
      }
      return true;
    }
    // A host-owned legend row (a symbol/OHLC row) also reveals on hover; swallow
    // its click so it never surfaces as a phantom id.
    if (action === 'row' && !externalId.startsWith('indicator:')) return true;
    if (!externalId.startsWith('indicator:')) return false;
    const instanceId = externalId.slice('indicator:'.length, sep);
    // `::row` is the hover target that reveals the controls, never an action.
    if (action === 'row') return true;
    const indicator = this._host._indicators.find((i) => i.id === instanceId);
    if (indicator === undefined) return false;
    const paneIndex = indicator.paneIndex;
    switch (action) {
      // A press on a button the policy withheld (a stale hit id) does nothing:
      // the user's press is exactly what a policy restricts.
      case 'close':
        this._host.removeIndicator(instanceId); // prunes its pane if it emptied
        return true;
      case 'hide':
        indicator.setVisible(!indicator.visible());
        return true;
      case 'up':
        this._host.movePane(paneIndex, -1);
        return true;
      case 'down':
        this._host.movePane(paneIndex, 1);
        return true;
      case 'collapse':
        this._host.setPaneCollapsed(paneIndex, !this._host.paneCollapsed(paneIndex));
        return true;
      case 'maximize':
        this._host.maximizePane(paneIndex);
        return true;
      // The engine is canvas-only and ships no DOM, so the settings form is the
      // host's. Everything it needs to *generate* one is on the descriptor
      // (`inputs`), and applying it is `indicator.setSettings(patch)`.
      case 'settings':
        if (indicator.policy().configurable !== false)
          this._host._emit('indicatorSettings', { instanceId, indicatorId: indicator.indicatorId, paneIndex });
        return true;
      // Same payload as the gear, and for the same reason: the engine holds no
      // code and no DOM, so it says which indicator was asked about and the
      // host decides what to show.
      case 'source':
        this._host._emit('indicatorSource', { instanceId, indicatorId: indicator.indicatorId, paneIndex });
        return true;
      default:
        return false;
    }
  }

  /**
   * The chart's own control at a point, by its id: the ones that act on a
   * press of their own, which starts neither a pan nor an axis drag.
   */
  public _chromeHit(paneIndex: number, x: number, y: number): string | null {
    const pane = this._host._panes[paneIndex],
      plotX = x - this._host._leftAxisWidth;
    if (this._indicatorLegendToggle !== null && pane?.hasPrimitive(this._indicatorLegendToggle) === true) {
      const hit = this._indicatorLegendToggle.hitTest(plotX, y);
      if (hit !== null) return hit.externalId;
    }
    return this._pointedAxis === null ? null : (this._controlHit(paneIndex, plotX, y)?.externalId ?? null);
  }

  private _controlHit(paneIndex: number, plotX: number, y: number): PrimitiveHit | null {
    return this._controls !== null && this._host._panes[paneIndex]?.hasPrimitive(this._controls) === true ? this._controls.hitTest(plotX, y) : null;
  }

  /**
   * The pointer is over a pane's plot, over one of its price axes, or over
   * neither (null). Returns the axis button under it: an axis is outside the
   * plot, so nothing else hit-tests there.
   */
  public _point(at: { paneIndex: number; axis: PriceAxisSlot | null | undefined; plotX: number; y: number } | null): PrimitiveHit | null {
    const shown =
      at !== null &&
      (at.axis === null
        ? this._corner
        : at.axis !== undefined && this._host._axisChrome.priceButtons === true && this._host._navigation.zoomEnabled !== false);
    if (!shown) {
      if (this._pointed) {
        this._pointed = false;
        this._pointedAxis = null;
        this._controls?.refresh();
      }
      return null;
    }
    const controls = (this._controls ??= new PaneControls(() => this._controlsState()));
    const pane = this._host._panes[at.paneIndex];
    if (pane === undefined) return null;
    const moved = !pane.hasPrimitive(controls);
    if (moved) {
      this._host._panes.find((other) => other.hasPrimitive(controls))?.removePrimitive(controls);
      this._host._primitives._addPrimitive(at.paneIndex, controls);
    }
    const changed = !this._pointed || this._pointedAxis?.scaleId !== at.axis?.scaleId;
    this._pointed = true;
    this._pointedAxis = at.axis ?? null;
    if (moved || changed) controls.refresh();
    return at.axis === null ? null : this._controlHit(at.paneIndex, at.plotX, at.y);
  }

  /** The pane the buttons are on. By identity: it may have moved since they were drawn. */
  private _controlsPane(): number {
    const controls = this._controls;
    return controls === null ? -1 : this._host._panes.findIndex((pane) => pane.hasPrimitive(controls));
  }

  private _controlsState(): PaneControlsState | null {
    const paneIndex = this._controlsPane();
    const pane = this._host._panes[paneIndex];
    if (!this._pointed || pane === undefined) return null;
    const { _layout: layout, _panes: panes, _primaryPane: primary } = this._host;
    const slot = this._pointedAxis;
    const maximized = layout._maximizedPane === paneIndex;
    const state = { paneIndex, collapsed: layout._collapsedShown(paneIndex), maximized };
    if (slot !== null) {
      // The left strip starts left of the plot, whose edge is the origin here.
      const axis = { x: slot.x - this._host._leftAxisWidth, width: slot.width, scale: pane.scaleFor(slot.scaleId) };
      return state.collapsed ? null : { ...state, actions: [], axis };
    }
    const actions: PaneLegendAction[] = [];
    if (panes.length > 1 && !maximized) {
      const movable = (to: number): boolean =>
        panes[to] !== undefined && (this._host._movablePrimaryPane || (pane !== primary && panes[to] !== primary));
      if (movable(paneIndex - 1)) actions.push('up');
      if (movable(paneIndex + 1)) actions.push('down');
      if (pane !== primary) {
        if (this._host._indicators.every((study) => study.paneIndex !== paneIndex || study.policy().removable !== false)) actions.push('close');
        actions.push('collapse');
      }
    }
    if (panes.length > 1 && !state.collapsed) actions.push('maximize');
    return { ...state, actions, axis: null };
  }

  /** One of those buttons, pressed. */
  private _runControl(action: string): void {
    const paneIndex = this._controlsPane();
    const state = this._controlsState();
    if (state === null) return;
    const scaleId = this._pointedAxis?.scaleId;
    if (state.axis !== null && scaleId !== undefined) {
      const { scale } = state.axis;
      if (action === 'autoFit') this._host.setPriceAxisAutoFit(paneIndex, scaleId, !axisFitted(scale));
      else if (action === 'log')
        this._host.setPriceAxisOptions(paneIndex, scaleId, { mode: scale.options.mode === 'logarithmic' ? 'linear' : 'logarithmic' });
    } else if (action === 'up') this._host.movePane(paneIndex, -1);
    else if (action === 'down') this._host.movePane(paneIndex, 1);
    else if (action === 'close') this._host.removePane(paneIndex);
    else if (action === 'collapse') this._host.setPaneCollapsed(paneIndex, !state.collapsed);
    else if (action === 'maximize') this._host.maximizePane(paneIndex);
  }
}
