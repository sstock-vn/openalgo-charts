/**
 * `dismissOnOutside`: the dialogs a host lists close on a press on their
 * scrim, the way a popover closes on a press outside it; every other modal
 * keeps refusing it. Driven through the shell's own overlay stack, so the
 * scrim and the outside press are the real ones.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createOverlayStack, type WidgetContext } from '../src/widget/context';
import { surfaceContext } from '../src/widget/dialog-dismiss';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

function harness() {
  const doc = fakeWidgetDocument();
  const root = fakeContainer(doc, 800, 600);
  const stack = createOverlayStack(root as unknown as HTMLElement, doc as unknown as Document);
  const ctx = { openOverlay: (el: HTMLElement, o?: Parameters<WidgetContext['openOverlay']>[1]) => stack.open(el, o) } as unknown as WidgetContext;
  const panel = (): HTMLElement => {
    const el = doc.createElement('div');
    (el as unknown as FakeElement).rect = { left: 200, top: 150, width: 400, height: 300 };
    return el as unknown as HTMLElement;
  };
  // Each modal has a scrim of its own; a press outside lands on the newest.
  const scrim = (): FakeElement => {
    const found = (root as unknown as FakeElement).querySelectorAll('.oac-scrim');
    if (found.length === 0) throw new Error('no scrim');
    return found[found.length - 1];
  };
  return { stack, ctx, panel, scrim };
}

describe('dismissOnOutside', () => {
  it('hands back the shell context unchanged for a surface the host did not list', () => {
    const { ctx } = harness();
    expect(surfaceContext(ctx, ['indicatorPicker'], 'settings')).toBe(ctx);
    expect(surfaceContext(ctx, undefined, 'indicatorPicker')).toBe(ctx);
  });

  it('closes a listed dialog on a press on its scrim', () => {
    const { stack, ctx, panel, scrim } = harness();
    surfaceContext(ctx, ['indicatorPicker'], 'indicatorPicker').openOverlay(panel(), { placement: 'center' });
    expect(stack.size()).toBe(1);
    fire(scrim(), 'pointerdown', { button: 0 });
    expect(stack.size()).toBe(0);
  });

  it('keeps a dialog the host did not list open on the same press', () => {
    const { stack, ctx, panel, scrim } = harness();
    surfaceContext(ctx, ['indicatorPicker'], 'settings').openOverlay(panel(), { placement: 'center' });
    fire(scrim(), 'pointerdown', { button: 0 });
    expect(stack.size()).toBe(1);
  });

  it('applies to the surface itself only: a confirmation it opens stays modal', () => {
    const { stack, ctx, panel, scrim } = harness();
    const surface = surfaceContext(ctx, ['layouts'], 'layouts');
    surface.openOverlay(panel(), { placement: 'center' });
    surface.openOverlay(panel(), { placement: 'center' });
    fire(scrim(), 'pointerdown', { button: 0 });
    expect(stack.size()).toBe(2);
  });

  it('leaves an explicit choice by the dialog alone', () => {
    const { stack, ctx, panel, scrim } = harness();
    surfaceContext(ctx, ['indicatorPicker'], 'indicatorPicker').openOverlay(panel(), { placement: 'center', dismissOnOutside: false });
    fire(scrim(), 'pointerdown', { button: 0 });
    expect(stack.size()).toBe(1);
  });
});
