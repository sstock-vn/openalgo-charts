/**
 * `ColorPickerLook` (`WidgetOptions.colorPicker`): a host palette and its
 * columns, the opacity slider on every colour, the custom colour as a plus
 * swatch, and the current colour ringed.
 */
import { describe, expect, it } from 'vitest';
import { installDom, type FakeElement } from './widget-form.test';
import { createColorPicker, type ColorPickerLook } from '../src/widget/color-picker';
import { renderForm } from '../src/widget/form';

const PALETTE_80 = Array.from({ length: 80 }, (_, i) => `#${(i * 3 + 16).toString(16).padStart(2, '0')}${'8040'}`);

function picker(value: string, look: ColorPickerLook = {}) {
  const { doc } = installDom();
  const changes: string[] = [];
  const p = createColorPicker(doc as unknown as Document, { ...look, id: 'c', label: 'Color', value, onChange: (v) => changes.push(v) });
  p.trigger.click();
  const el = p.el as unknown as FakeElement;
  return { p, el, changes };
}

describe('colour picker look', () => {
  it('defaults unchanged', () => {
    const { el } = picker('#ef5350');
    expect(el.querySelectorAll('.oac-color__palette button').length).toBe(10);
    expect(el.querySelector('.oac-color__custom')).not.toBeNull();
    expect(el.querySelector('.oac-color__opacity')).toBeNull();
    expect(el.querySelector('.is-current')).toBeNull();
  });

  it('80 swatches in 10 columns', () => {
    const { el } = picker('#ef5350', { palette: PALETTE_80, columns: 10 });
    expect(el.querySelectorAll('.oac-color__palette .oac-color__choice').length).toBe(80);
    const pop = el.querySelector('.oac-color__popover') as unknown as { style: Record<string, string> };
    expect(pop.style['--oac-color-cols']).toBe('10');
  });

  it('current colour ringed', () => {
    const { el } = picker('rgba(0,128,64,0.5)', { palette: ['#ff0000', '#008040'], markCurrent: true });
    const current = el.querySelectorAll('.oac-color__palette .is-current');
    expect(current.length).toBe(1);
    expect((current[0] as FakeElement).title).toBe('#008040');
  });

  it('opacity always writes rgba for a hex', () => {
    const { el, changes } = picker('#ef5350', { opacity: 'always' });
    const range = el.querySelector('.oac-color__opacity input') as FakeElement;
    expect(range).not.toBeNull();
    range.value = '40';
    range.fire('change');
    expect(changes).toEqual(['rgba(239,83,80,0.4)']);
  });

  it("custom 'add' is a plus swatch after the palette, and false drops it", () => {
    const add = picker('#ef5350', { palette: ['#ff0000'], custom: 'add' }).el;
    const swatches = add.querySelectorAll('.oac-color__palette button');
    expect(swatches.length).toBe(2);
    expect((swatches[1] as FakeElement).textContent).toBe('+');
    expect(picker('#ef5350', { custom: false }).el.querySelector('.oac-color__custom')).toBeNull();
  });

  it('a form passes the look to its pickers', () => {
    const dom = installDom();
    const host = dom.doc.createElement('div');
    dom.root.appendChild(host);
    renderForm(host as unknown as HTMLElement, [{ key: 'c', kind: 'color', label: 'C' }], {
      values: { c: '#ffffff' },
      idPrefix: 'look',
      onChange: () => {},
      colorPicker: { palette: ['#010203', '#040506', '#070809'] },
    });
    (host.querySelector('.oac-color__trigger') as FakeElement).click();
    expect(host.querySelectorAll('.oac-color__palette button').length).toBe(3);
  });
});
