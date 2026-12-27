import type {AnnotationPoint as Point} from '../../models/annotation';

export type DrawingTool = 'rectangle' | 'polygon' | 'lasso';

/** An outline that has not been accepted yet. */
export type Drawing = {
    vertices: Point[];
    /** Where the next vertex would be. */
    cursor?: Point;
    isPressed: boolean;
};

export type DrawingAction =
    | {type: 'press' | 'move' | 'release' | 'click'; point: Point}
    | {type: 'replace'; drawing: Drawing};

export const emptyDrawing: Drawing = {vertices: [], isPressed: false};

/** The lasso follows the pointer while it is pressed, the other tools add one vertex per click. */
export function drawingReducer(tool: DrawingTool | undefined, drawing: Drawing, action: DrawingAction): Drawing {
    if (action.type === 'replace') return action.drawing;
    if (!tool) return drawing;

    const {vertices, isPressed} = drawing;
    const {type, point} = action;

    if (type === 'move' && !isPressed) return vertices.length > 0 ? {...drawing, cursor: point} : drawing;
    if (tool === 'lasso') {
        if (type === 'press') return {vertices: [...vertices, point], isPressed: true};
        if (type === 'move') return {vertices: [...vertices, point], isPressed: true};
        if (type === 'release') return {...drawing, isPressed: false};
        return drawing;
    }
    if (type !== 'click' || (tool === 'rectangle' && vertices.length === 2)) return drawing;
    return {...drawing, vertices: [...vertices, point]};
}

/** The finished outline, or nothing if there are not enough vertices yet. */
export function finish(tool: DrawingTool, {vertices}: Drawing): Point[] | undefined {
    switch (tool) {
        case 'rectangle':
            return vertices.length === 2 ? corners(vertices[0], vertices[1]) : undefined;
        case 'polygon':
            return vertices.length >= 3 ? vertices : undefined;
        case 'lasso':
            return vertices.length > 3 ? vertices : undefined;
    }
}

/** What to draw so far: the open line through all vertices, and the outline that accepting would lead to. */
export function preview(tool: DrawingTool, {vertices, cursor}: Drawing): {line: Point[]; outline: Point[]} {
    if (tool === 'rectangle') {
        const [first, second = cursor] = vertices;
        return {line: [], outline: first && second ? corners(first, second) : []};
    }
    return {
        line: tool === 'polygon' ? vertices : [],
        outline: cursor ? [...vertices, cursor] : vertices
    };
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
