/**
 * The widget stylesheet: one `<style>` per document, every rule scoped under
 * `.oac-widget`, every colour a token from `tokens.ts`.
 *
 * Nothing here names a colour twice or reaches outside the widget root. A
 * host page keeps its own cascade, and two widgets on one page share the one
 * sheet while carrying their own token values inline, so one can be dark and
 * the other light.
 *
 * The rules follow the craft standard in CLAUDE.md: styled scrollbars on
 * every scrolling surface, no browser-default checkbox, select or colour
 * input, small square swatches, dense rows, muted uppercase section heads.
 * The dialog modules mount inside `.oac-widget`, so they inherit all of it.
 */
/** Id of the injected `<style>`; one per document. */
export declare const WIDGET_STYLE_ID = "oac-widget-css";
export declare const WIDGET_CSS: string;
/**
 * Put the stylesheet into `doc` once. Safe to call per widget: the second
 * call leaves a populated sheet untouched. An empty server-rendered sheet
 * is filled in place, preserving its nonce. `extra` is appended to the
 * shell's rules when filling the sheet; the dialog modules hand theirs in
 * here, so the page still carries one sheet. `nonce` authorizes the style
 * element under CSP; the host controls its style-attribute policy separately.
 */
export declare function injectWidgetStyles(doc: Document, extra?: string, nonce?: string): HTMLStyleElement;
/**
 * Add the rules of a part that loads on first use (lazy.ts) to the sheet,
 * once per document. Appended to the widget's own sheet they keep its CSP
 * nonce, and they come after every rule they refine, as they did when the
 * part was bundled in. A page with no sheet gets none here, as before.
 */
export declare function addWidgetStyles(doc: Document, css: string): void;
