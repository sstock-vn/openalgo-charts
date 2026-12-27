import { type WidgetContext } from './context.js';
import { type RailHandle } from './rail.js';
type MakeAction = (name: string, label: string, run: (button: HTMLButtonElement) => void) => HTMLButtonElement;
interface DrawingSheetOptions {
    rail: RailHandle;
    tools: readonly string[] | undefined;
    makeAction: MakeAction;
    historyActions(): HTMLButtonElement[];
    refresh(): void;
    close(): void;
}
/** Keep the fields mounted while drawing events replace only stateful rows. */
export declare function mountMobileDrawings(ctx: WidgetContext, body: HTMLElement, opts: DrawingSheetOptions): () => void;
export declare const MOBILE_DRAWINGS_CSS: string;
export {};
