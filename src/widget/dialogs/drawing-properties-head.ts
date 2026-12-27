/**
 * The title bar of the drawing properties dialog: what moves a centred
 * dialog (its title bar, as TradingView's), and the pencil that renames the
 * drawing (`DrawingPropertiesLayout.rename`, written to `props.name`).
 */
import type { WidgetContext } from '../context';
import { attachToolbarGrip } from '../drawing-toolbar-spot';
import { button, el } from '../form';
import { widgetText } from '../localization';

/** Drag `panel` by `head`; a press on a control in the head stays that control's. Returns the detach. */
export function attachDialogDrag(doc: Document, head: HTMLElement, panel: HTMLElement): () => void {
  const onControl = (target: EventTarget | null): boolean =>
    (target as { closest?(selector: string): unknown } | null)?.closest?.('button, input') != null;
  return attachToolbarGrip(doc, head, (dx, dy) => {
    panel.style.left = `${(parseFloat(panel.style.left) || 0) + dx}px`;
    panel.style.top = `${(parseFloat(panel.style.top) || 0) + dy}px`;
  }, () => {}, onControl);
}

/**
 * The pencil that turns the title into a name box: Enter or leaving the box
 * writes the trimmed name through `write` (empty removes it), Escape keeps
 * the old one. `current` reads the name the box opens with.
 */
export function renameControl(ctx: WidgetContext, head: HTMLElement, current: () => string, write: (name: string | undefined) => void): HTMLElement {
  const doc = ctx.document;
  const pencil = button(doc, { label: widgetText(ctx, 'Rename'), icon: 'pencil', iconOnly: true, onClick: () => {
    const title = head.querySelector('.oac-dialog__title') as HTMLElement | null;
    const box = el(doc, 'input', 'oac-input oac-props__name');
    box.type = 'text';
    box.value = current();
    box.setAttribute('aria-label', widgetText(ctx, 'Rename'));
    let done = false;
    const finish = (keep: boolean): void => {
      if (done) return;
      done = true;
      box.remove();
      if (title !== null) title.hidden = false;
      pencil.hidden = false;
      if (keep) write(box.value.trim() === '' ? undefined : box.value.trim());
    };
    box.addEventListener('keydown', (event) => {
      const key = (event as KeyboardEvent).key;
      if (key === 'Enter' || key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(key === 'Enter'); }
    });
    box.addEventListener('blur', () => { finish(true); });
    if (title !== null) title.hidden = true;
    pencil.hidden = true;
    head.insertBefore(box, pencil);
    box.focus();
  } });
  pencil.dataset.act = 'rename';
  return pencil;
}
