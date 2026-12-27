/**
 * A popup menu row may carry a second level: the drawing toolbar's more menu
 * groups its stacking and visibility choices that way. The submenu opens
 * beside its row, a pick in it runs once and closes both levels, and the keys
 * walk in and out of it.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createOverlayStack, type OverlayStack } from '../src/widget/context';
import { openMenu, type MenuRow } from '../src/widget/menu';
import { installDom, asDoc, asEl, type FakeElement, type Dom } from './widget-form.test';

interface Rig {
  dom: Dom;
  stack: OverlayStack;
  anchor: FakeElement;
  q(sel: string): FakeElement | null;
  qa(sel: string): FakeElement[];
}
const stacks: OverlayStack[] = [];
afterEach(() => {
  for (const s of stacks.splice(0)) s.destroy();
});

function rig(): Rig {
  const dom = installDom();
  const stack = createOverlayStack(asEl(dom.root), asDoc(dom.doc));
  stacks.push(stack);
  const anchor = dom.doc.createElement('button');
  anchor.rect = { left: 300, top: 10, width: 30, height: 28 };
  dom.root.appendChild(anchor);
  const layer = (): FakeElement => stack.layer as unknown as FakeElement;
  return { dom, stack, anchor, q: (sel) => layer().querySelector(sel), qa: (sel) => layer().querySelectorAll(sel) };
}

function open(r: Rig, rows: ReadonlyArray<MenuRow | string>): void {
  openMenu({ document: asDoc(r.dom.doc), openOverlay: (el, opts) => r.stack.open(el, opts), translate: undefined }, asEl(r.anchor), rows);
}

const rowsOf = (menu: FakeElement): FakeElement[] => menu.querySelectorAll('.oac-menu__row');

describe('menu rows with children', () => {
  const rows = (ran: string[]): MenuRow[] => [
    {
      label: 'Clone',
      onSelect: () => {
        ran.push('clone');
      },
    },
    {
      label: 'Order',
      onSelect: () => {
        ran.push('order');
      },
      children: [
        {
          label: 'Bring to front',
          onSelect: () => {
            ran.push('front');
          },
        },
        {
          label: 'Send to back',
          onSelect: () => {
            ran.push('back');
          },
        },
      ],
    },
  ];

  it('opens the children beside the row on hover, and a pick runs it once and closes both menus', () => {
    const r = rig();
    const ran: string[] = [];
    open(r, rows(ran));
    const [, parent] = rowsOf(r.q('.oac-menu') as FakeElement);
    expect(parent!.getAttribute('aria-haspopup')).toBe('menu');
    expect(parent!.querySelector('.oac-menu__more')).not.toBeNull();
    parent!.fire('pointerenter');
    expect(r.stack.size()).toBe(2);
    expect(parent!.getAttribute('aria-expanded')).toBe('true');
    parent!.fire('pointerenter');
    expect(r.stack.size()).toBe(2);
    const sub = r.qa('.oac-menu')[1]!;
    rowsOf(sub)[1]!.click();
    expect(ran).toEqual(['back']);
    expect(r.stack.size()).toBe(0);
  });

  it('a click on the parent row opens the children rather than running it', () => {
    const r = rig();
    const ran: string[] = [];
    open(r, rows(ran));
    rowsOf(r.q('.oac-menu') as FakeElement)[1]!.click();
    expect(ran).toEqual([]);
    expect(r.stack.size()).toBe(2);
    expect(r.dom.doc.activeElement).toBe(rowsOf(r.qa('.oac-menu')[1]!)[0]);
  });

  it('ArrowRight opens and focuses the first child, ArrowLeft returns to the parent row', () => {
    const r = rig();
    open(r, rows([]));
    const menu = r.q('.oac-menu') as FakeElement;
    const parent = rowsOf(menu)[1]!;
    parent.focus();
    menu.fire('keydown', { key: 'ArrowRight' });
    const sub = r.qa('.oac-menu')[1]!;
    expect(r.dom.doc.activeElement).toBe(rowsOf(sub)[0]);
    sub.fire('keydown', { key: 'ArrowLeft' });
    expect(r.stack.size()).toBe(1);
    expect(r.dom.doc.activeElement).toBe(parent);
  });

  it('moving onto a plain row closes the open children', () => {
    const r = rig();
    open(r, rows([]));
    const [plain, parent] = rowsOf(r.q('.oac-menu') as FakeElement);
    parent!.fire('pointerenter');
    expect(r.stack.size()).toBe(2);
    plain!.fire('pointerenter');
    expect(r.stack.size()).toBe(1);
  });
});
