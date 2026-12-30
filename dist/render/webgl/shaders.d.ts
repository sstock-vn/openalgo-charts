export interface ShapeProgram {
    program: WebGLProgram;
    aPos: number;
    aColor: number;
    aLocal: number;
    aShape: number;
    uResolution: WebGLUniformLocation | null;
}
/** Compile and link the shapes program and look up its attribute and uniform slots. */
export declare function compileShapeProgram(gl: WebGL2RenderingContext): ShapeProgram;
/**
 * Point the program's attributes at the interleaved vertex layout of the
 * currently bound array buffer. Recorded on the bound vertex array object, so
 * this runs once per context, not per frame.
 */
export declare function bindShapeAttributes(gl: WebGL2RenderingContext, p: ShapeProgram): void;
