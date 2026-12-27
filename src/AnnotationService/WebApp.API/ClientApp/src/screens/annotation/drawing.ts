import type {AnnotationPoint as Point} from '../../models/annotation';

export type DrawingTool = 'rectangle' | 'lasso' | 'polygon';

/** The corners of a rectangle that is being dragged, or the vertices of any other outline. */
export type Drawing = {
    vertices: Point[];
    /** Where the next corner of a polygon would be. */
    cursor?: Point;
    isPressed: boolean;
};

export type DrawingAction =
    | {type: 'press' | 'move' | 'release'; point: Point}
    /** Takes back a press that turned out to be the first finger of two. */
    | {type: 'retract'}
    | {type: 'reset'};

export const emptyDrawing: Drawing = {vertices: [], isPressed: false};

/** Rectangles and lassos are drawn while the pointer is pressed, polygons get a corner with every press. */
export function drawingReducer(tool: DrawingTool | undefined, drawing: Drawing, action: DrawingAction): Drawing {
    if (action.type === 'reset') return emptyDrawing;
    if (!tool) return drawing;
    if (action.type === 'retract') {
        if (tool !== 'polygon') return emptyDrawing;
        return drawing.isPressed ? {vertices: drawing.vertices.slice(0, -1), isPressed: false} : drawing;
    }

    const {vertices, isPressed} = drawing;
    const {type, point} = action;

    if (type === 'release') return {...drawing, isPressed: false};
    if (tool === 'polygon') {
        return type === 'press'
            ? {vertices: [...vertices, point], isPressed: true}
            : vertices.length > 0 ? {...drawing, cursor: point} : drawing;
    }
    if (type === 'press') return {vertices: [point], isPressed: true};
    if (!isPressed) return drawing;
    return {...drawing, vertices: tool === 'rectangle' ? [vertices[0], point] : [...vertices, point]};
}

/** The finished outline, or nothing if there is not enough of it. */
export function finish(tool: DrawingTool, {vertices}: Drawing): Point[] | undefined {
    if (tool === 'rectangle') return vertices.length === 2 ? corners(vertices[0], vertices[1]) : undefined;
    return vertices.length > 2 ? vertices : undefined;
}

/** The outline that finishing would lead to, up to the pointer. */
export function preview(tool: DrawingTool, {vertices, cursor}: Drawing): Point[] {
    if (tool === 'rectangle') return vertices.length === 2 ? corners(vertices[0], vertices[1]) : [];
    return cursor ? [...vertices, cursor] : vertices;
}

function corners(a: Point, b: Point): Point[] {
    const left = Math.min(a.time, b.time);
    const right = Math.max(a.time, b.time);
    const low = Math.min(a.frequency, b.frequency);
    const high = Math.max(a.frequency, b.frequency);
    return [
        {time: left, frequency: low},
        {time: left, frequency: high},
        {time: right, frequency: high},
        {time: right, frequency: low}
    ];
}
