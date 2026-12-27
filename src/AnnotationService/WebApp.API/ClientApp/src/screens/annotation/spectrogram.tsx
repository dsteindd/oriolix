import {Box, Typography} from '@mui/material';
import {
    memo, type PointerEvent, type Ref, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState
} from 'react';
import {useElementSize} from '../../hooks/use-element-size';
import {useHotkeys} from '../../hooks/use-hotkeys';
import type {Annotation, AnnotationPoint} from '../../models/annotation';
import {formatFrequency, formatSeconds} from '../../utils/format';
import {type Drawing, drawingReducer, type DrawingTool, emptyDrawing, finish, preview} from './drawing';
import {SpectrogramImage} from './spectrogram-image';
import {type Mode, modes} from './modes';
import {type Bounds, pan, timeRange, toPoint, toPosition, type Viewport, zoom} from './viewport';

const height = 300;
const wheelZoom = 0.99;
const wheelPan = 0.01;

type SpectrogramProps = {
    fileId: string;
    bounds: Bounds;
    viewport: Viewport;
    onViewportChange: (viewport: Viewport) => void;
    annotations: Annotation[];
    mode: Mode;
    /** Tells whether the annotation could be saved. */
    onDraw: (points: AnnotationPoint[]) => Promise<boolean>;
    onDelete: (annotation: Annotation) => void;
    imageFilter?: string;
    lineColor: string;
    /** The player moves this element by itself, so that playing audio does not render anything. */
    playbackBarRef: Ref<HTMLDivElement>;
};

type Size = {width: number; height: number};
type Drag = {x: number; y: number; viewport: Viewport};

export function Spectrogram({
    fileId, bounds, viewport, onViewportChange, annotations, mode, onDraw, onDelete, imageFilter, lineColor,
    playbackBarRef
}: SpectrogramProps) {
    const [measureRef, size] = useElementSize();
    const surface = useRef<SVGSVGElement>(null);
    const [cursor, setCursor] = useState<AnnotationPoint>();
    const [drag, setDrag] = useState<Drag>();

    const {tool} = modes[mode];
    const [drawing, dispatch] = useReducer(
        (state: Drawing, action: Parameters<typeof drawingReducer>[2]) => drawingReducer(tool, state, action),
        emptyDrawing
    );
    const setDrawing = (newDrawing: Drawing) => dispatch({type: 'replace', drawing: newDrawing});

    // A new tool starts with a new drawing.
    const [lastTool, setLastTool] = useState(tool);
    if (tool !== lastTool) {
        setLastTool(tool);
        setDrawing(emptyDrawing);
    }

    /** Also works outside of the spectrogram, where the pointer can get while it is pressed. */
    const positionOf = ({clientX, clientY}: {clientX: number; clientY: number}) => {
        const area = surface.current!.getBoundingClientRect();
        const limit = (value: number) => Math.min(Math.max(value, 0), 1);
        return {x: limit((clientX - area.left) / area.width), y: limit((clientY - area.top) / area.height)};
    };
    const pointOf = (event: {clientX: number; clientY: number}) => toPoint(positionOf(event), viewport);

    const accept = async () => {
        const points = tool && finish(tool, drawing);
        if (!points) return;
        setDrawing(emptyDrawing);
        if (!(await onDraw(points))) setDrawing(drawing);
    };

    useHotkeys({
        Enter: () => void accept(),
        Escape: () => setDrawing(emptyDrawing)
    });

    const handleWheel = useEffectEvent((event: WheelEvent) => {
        // The page must not scroll or zoom. React could not prevent that, because its listener is passive.
        event.preventDefault();

        const {altKey, ctrlKey, shiftKey} = event;
        // Browsers turn the wheel sideways while shift is pressed.
        const isSideways = event.deltaX !== 0 && !shiftKey;
        const direction = Math.sign(event.deltaY || event.deltaX);
        if (altKey && ctrlKey) return;

        if (altKey || isSideways) {
            const amount = direction * wheelPan;
            onViewportChange(altKey && shiftKey
                ? pan(viewport, 0, amount, bounds)
                : pan(viewport, -amount, 0, bounds));
        } else if (ctrlKey || !shiftKey) {
            const axes = !ctrlKey ? 'both' : shiftKey ? 'frequency' : 'time';
            onViewportChange(zoom(viewport, wheelZoom ** -direction, positionOf(event), axes, bounds));
        }
    });

    useEffect(() => {
        const element = surface.current!;
        const listener = (event: WheelEvent) => handleWheel(event);
        element.addEventListener('wheel', listener, {passive: false});
        return () => element.removeEventListener('wheel', listener);
    }, []);

    const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        if (event.button !== 0) return;
        if (mode === 'navigate' && event.altKey) {
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrag({x: event.clientX, y: event.clientY, viewport});
        } else if (tool === 'lasso') {
            event.currentTarget.setPointerCapture(event.pointerId);
            dispatch({type: 'press', point: pointOf(event)});
        }
    };

    const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
        const point = pointOf(event);
        setCursor(point);
        dispatch({type: 'move', point});

        if (drag && !event.altKey) {
            setDrag(undefined);
        } else if (drag) {
            const byTime = (drag.x - event.clientX) / size.width;
            const byFrequency = (event.clientY - drag.y) / size.height;
            onViewportChange(pan(drag.viewport, byTime, byFrequency, bounds));
        }
    };

    const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
        setDrag(undefined);
        dispatch({type: 'release', point: pointOf(event)});
    };

    return (
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) 90px',
                columnGap: 1,
                rowGap: 1
            }}
        >
            <div ref={measureRef} style={{position: 'relative', height, overflow: 'hidden'}}>
                <SpectrogramImage
                    fileId={fileId}
                    bounds={bounds}
                    viewport={viewport}
                    width={size.width}
                    height={height}
                    filter={imageFilter}
                />
                <div
                    ref={playbackBarRef}
                    style={{position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: lineColor}}
                />
                <svg
                    ref={surface}
                    width="100%"
                    height="100%"
                    role="img"
                    aria-label="Spectrogram"
                    style={{position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none', cursor: tool && 'crosshair'}}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={() => setCursor(undefined)}
                    onClick={event => dispatch({type: 'click', point: pointOf(event)})}
                    onContextMenu={event => {
                        // Without a tool the right button opens the menu with all tools.
                        if (!tool) return;
                        event.preventDefault();
                        event.stopPropagation();
                        void accept();
                    }}
                >
                    <AnnotationShapes
                        annotations={annotations}
                        viewport={viewport}
                        size={size}
                        color={lineColor}
                        onDelete={mode === 'delete' ? onDelete : undefined}
                    />
                    {tool && <DrawingShape {...{tool, drawing, viewport, size}} color={lineColor}/>}
                </svg>
            </div>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                }}
            >
                <Typography>{formatFrequency(viewport.maxF)}</Typography>
                <Typography>{formatFrequency(viewport.minF)}</Typography>
            </Box>
            <Box sx={{display: 'flex', justifyContent: 'space-between'}}>
                <Typography>{formatSeconds(viewport.minT)}</Typography>
                {cursor && (
                    <Typography>
                        (t, f) = ({formatSeconds(cursor.time)}, {formatFrequency(cursor.frequency)})
                    </Typography>
                )}
                <Typography>{formatSeconds(viewport.maxT)}</Typography>
            </Box>
        </Box>
    );
}

type AnnotationShapesProps = {
    annotations: Annotation[];
    viewport: Viewport;
    size: Size;
    color: string;
    /** Only given while annotations can be deleted by clicking on them. */
    onDelete?: (annotation: Annotation) => void;
};

const AnnotationShapes = memo(function AnnotationShapes({
    annotations, viewport, size, color, onDelete
}: AnnotationShapesProps) {
    const shapes = useMemo(
        () => annotations
            .map((annotation, index) => ({
                annotation,
                range: timeRange(annotation.points),
                // Neighbours are less likely to cover each other's label this way.
                isLabelOnTop: index % 2 === 0
            }))
            // The shortest are painted last, so that longer ones around them do not take their clicks.
            .sort((a, b) => (b.range.max - b.range.min) - (a.range.max - a.range.min)),
        [annotations]
    );

    return shapes
        .filter(({range}) => range.max > viewport.minT && range.min < viewport.maxT)
        .map(({annotation, isLabelOnTop}) => {
            const pixels = toPixels(annotation.points, viewport, size);
            const left = Math.min(...pixels.map(([x]) => x));
            const rows = pixels.map(([, y]) => y);
            const canDelete = onDelete !== undefined && annotation.isOwned;

            return (
                <g key={annotation.id} opacity={annotation.isOwned ? 1 : 0.5} pointerEvents="none">
                    <polygon
                        points={pixels.join(' ')}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        pointerEvents={canDelete ? 'all' : 'none'}
                        cursor={canDelete ? 'pointer' : undefined}
                        onClick={() => onDelete?.(annotation)}
                    />
                    <text
                        x={left}
                        y={isLabelOnTop ? Math.min(...rows) - 8 : Math.max(...rows) + 24}
                        fill={color}
                        fontFamily="serif"
                        fontSize={16}
                    >
                        {annotation.primaryLabel.name}
                    </text>
                </g>
            );
        });
});

const dashes: Record<DrawingTool, string> = {rectangle: '5 15', polygon: '5 20', lasso: '2 5'};

type DrawingShapeProps = {
    tool: DrawingTool;
    drawing: Drawing;
    viewport: Viewport;
    size: Size;
    color: string;
};

function DrawingShape({tool, drawing, viewport, size, color}: DrawingShapeProps) {
    const {line, outline} = preview(tool, drawing);
    const pointsOf = (points: AnnotationPoint[]) => toPixels(points, viewport, size).join(' ');

    return (
        <g fill="none" stroke={color} strokeWidth={2} pointerEvents="none">
            <polyline points={pointsOf(line)}/>
            <polygon points={pointsOf(outline)} strokeDasharray={dashes[tool]}/>
        </g>
    );
}

function toPixels(points: AnnotationPoint[], viewport: Viewport, {width, height}: Size): [number, number][] {
    return points.map(point => {
        const {x, y} = toPosition(point, viewport);
        return [x * width, y * height];
    });
}
