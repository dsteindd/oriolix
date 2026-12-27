import {Box} from '@mui/material';
import {memo, useMemo} from 'react';
import type {Annotation, AnnotationPoint} from '../../models/annotation';
import {type Drawing, type DrawingTool, preview} from './drawing';
import {type Handle, handlesOf} from './editing';
import {type Box as PixelBox, placeTags, tagHeight} from './tags';
import {timeRange, toPosition, type Viewport} from './viewport';

export type Size = {width: number; height: number};

type ShapesProps = {
    annotations: Annotation[];
    viewport: Viewport;
    size: Size;
    selectedId?: string;
    colorOf: (label: string) => string;
};

export function toPixels(points: AnnotationPoint[], viewport: Viewport, {width, height}: Size): [number, number][] {
    return points.map(point => {
        const {x, y} = toPosition(point, viewport);
        return [x * width, y * height];
    });
}

/** The visible annotations with the longest first, so that the ones around others do not take their clicks. */
export function useVisibleAnnotations(annotations: Annotation[], {minT, maxT}: Viewport): Annotation[] {
    const byLength = useMemo(
        () => annotations
            .map(annotation => ({annotation, range: timeRange(annotation.points)}))
            .sort((a, b) => (b.range.max - b.range.min) - (a.range.max - a.range.min)),
        [annotations]
    );
    return useMemo(
        () => byLength.filter(({range}) => range.max > minT && range.min < maxT).map(({annotation}) => annotation),
        [byLength, minT, maxT]
    );
}

/** Tells the spectrogram with data attributes what is below the pointer. */
export const AnnotationShapes = memo(function AnnotationShapes({
    annotations, viewport, size, selectedId, colorOf, isSelectable
}: ShapesProps & {isSelectable: boolean}) {
    return annotations.map(({id, points, primaryLabel, isOwned}) => {
        const isSelected = id === selectedId;
        const color = colorOf(primaryLabel.name);
        const outline = toPixels(points, viewport, size).join(' ');

        return (
            <g
                key={id}
                data-annotation={id}
                pointerEvents={isSelectable ? 'all' : 'none'}
                cursor={isSelected && isOwned ? 'move' : 'pointer'}
                style={{touchAction: isSelected && isOwned ? 'none' : undefined}}
            >
                {/* A dark line below the bright one can be seen on every color. */}
                <polygon points={outline} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={isSelected ? 6 : 4}/>
                <polygon
                    className="annotation-outline"
                    points={outline}
                    fill={color}
                    fillOpacity={isSelected ? 0.1 : 0.05}
                    stroke={color}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    strokeLinejoin="round"
                    strokeDasharray={isOwned ? undefined : '5 4'}
                />
            </g>
        );
    });
});

/** The names of the annotations. These are not part of the picture, because SVG text has no background. */
export const AnnotationTags = memo(function AnnotationTags({
    annotations, viewport, size, selectedId, colorOf
}: ShapesProps) {
    const byId = new Map(annotations.map(annotation => [annotation.id, annotation]));
    const tags = annotations.map(({id, primaryLabel, points}) => ({
        id,
        text: primaryLabel.name,
        box: boxAround(toPixels(points, viewport, size)),
        isImportant: id === selectedId
    }));

    return placeTags(tags, size.width, size.height).map(({id, x, y, width}) => {
        const {primaryLabel} = byId.get(id)!;
        return (
            <Box
                key={id}
                sx={{
                    position: 'absolute', height: tagHeight, px: 0.75, borderRadius: 0.75, pointerEvents: 'none',
                    fontSize: 11.5, fontWeight: 600, lineHeight: `${tagHeight}px`, color: '#0c111b',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    outline: '1px solid rgba(0, 0, 0, 0.5)'
                }}
                style={{left: x, top: y, maxWidth: width, backgroundColor: colorOf(primaryLabel.name)}}
            >
                {primaryLabel.name}
            </Box>
        );
    });
});

// Handles in the middle of a side need some room next to the ones in the corners.
const minSideLength = 40;

type EditHandlesProps = {points: AnnotationPoint[]; viewport: Viewport; size: Size};

export function EditHandles({points, viewport, size}: EditHandlesProps) {
    const box = boxAround(toPixels(points, viewport, size));
    const hasRoom = (handle: Handle) => 'vertex' in handle
        || ((handle.time || box.right - box.left > minSideLength)
            && (handle.frequency || box.bottom - box.top > minSideLength));

    return handlesOf(points).map((handle, index) => {
        if (!hasRoom(handle)) return null;
        const [[x, y]] = toPixels([handle.point], viewport, size);
        return (
            <g key={index} data-handle={index} cursor={cursorOf(handle)} style={{touchAction: 'none'}} pointerEvents="all">
                {/* Its border makes it larger for fingers. */}
                <rect className="handle-area" x={x - 9} y={y - 9} width={18} height={18} fill="none" stroke="transparent" strokeWidth={0}/>
                <rect x={x - 4.5} y={y - 4.5} width={9} height={9} rx={2} fill="#fff" stroke="#0c111b" strokeWidth={1.5}/>
            </g>
        );
    });
}

function cursorOf(handle: Handle): string {
    if ('vertex' in handle) return 'move';
    if (!handle.time) return 'ns-resize';
    if (!handle.frequency) return 'ew-resize';
    return (handle.time === 'min') === (handle.frequency === 'max') ? 'nwse-resize' : 'nesw-resize';
}

type DrawingShapeProps = {
    tool: DrawingTool;
    drawing: Drawing;
    viewport: Viewport;
    size: Size;
    color: string;
};

export function DrawingShape({tool, drawing, viewport, size, color}: DrawingShapeProps) {
    const outline = toPixels(preview(tool, drawing), viewport, size);
    const vertices = tool === 'polygon' ? toPixels(drawing.vertices, viewport, size) : [];

    return (
        <g pointerEvents="none">
            <polygon points={outline.join(' ')} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={4}/>
            <polygon points={outline.join(' ')} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={2}/>
            {vertices.map(([x, y], index) => (
                // The first one is larger, because clicking on it finishes the outline.
                <circle
                    key={index} cx={x} cy={y} r={index === 0 && vertices.length > 2 ? 7 : 4}
                    fill="#fff" stroke="#0c111b" strokeWidth={1.5}
                />
            ))}
        </g>
    );
}

export function boxAround(pixels: [number, number][]): PixelBox {
    const xs = pixels.map(([x]) => x);
    const ys = pixels.map(([, y]) => y);
    return {left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)};
}
