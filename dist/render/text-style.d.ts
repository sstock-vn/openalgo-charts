/** Internal structural contract shared by native text renderers. */
interface TextStyle {
    fontSize?: number;
    fontFamily?: string;
    bold?: boolean;
    italic?: boolean;
    textAlign?: 'left' | 'center' | 'right';
}
export declare function validateTextStyle(style: TextStyle): void;
export declare function hasTextStyle(style: TextStyle): boolean;
export declare function textFont(style: TextStyle | undefined, sizePx: number, family: string, bold?: boolean): string;
export {};
