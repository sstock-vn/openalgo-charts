/**
 * Closing an overlay whose focused field's blur handler takes the overlay
 * out first. A browser fires `blur` while it removes a focused element; when
 * that handler removes the same node, the outer `remove()` throws
 * NotFoundError. An inline text editor does exactly that (blur commits, and
 * the commit closes its panel), and a press outside closed it again.
 */
import { describe, expect, it, vi } from 'vitest';
import { createOverlayStack } from '../src/widget/context';
import { fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

/** `remove()` as a browser does it: blur a focused descendant first, then fail if the node is gone by then. */
function browserRemove(el: FakeElement): void {
  const native = el.remove.bind(el);
  el.remove = (): void => {
    if (el.parentNode === null) return;
    const doc = el.ownerDocument;
    const active = doc.activeElement;
    if (active !== null && active !== el && el.contains(active)) active.blur();
    if (el.parentNode === null) throw new Error("NotFoundError: Failed to execute 'remove' on 'Element'");
    native();
  };
}

describe('overlay close against a blur that removes the node', () => {
  it('closes once, without throwing, when the blur handler removed the panel', () => {
    const doc = fakeWidgetDocument();
    const root = fakeContainer(doc, 800, 600);
    const outside = doc.createElement('div');
    root.appendChild(outside);
    const stack = createOverlayStack(root as unknown as HTMLElement, doc as unknown as Document);
    const panel = doc.createElement('div');
    const field = doc.createElement('div');
    panel.appendChild(field);
    browserRemove(panel);
    const onClose = vi.fn();
    stack.open(panel as unknown as HTMLElement, { placement: 'below', modal: false, onClose });
    field.focus();
    // The editor's own blur handler: commit, and take its box out.
    field.addEventListener('blur', () => {
      panel.parentNode?.removeChild(panel);
    });

    expect(() => fire(outside, 'pointerdown', { button: 0 })).not.toThrow();
    expect(panel.parentNode).toBeNull();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
