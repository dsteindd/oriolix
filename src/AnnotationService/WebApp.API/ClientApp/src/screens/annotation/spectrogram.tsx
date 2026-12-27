import {Box} from '@mui/material';
import {type PointerEvent, type Ref, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState} from 'react';
import {useElementSize} from '../../hooks/use-element-size';
import {useHotkeys} from '../../hooks/use-hotkeys';
import type {Annotation, AnnotationPoint} from '../../models/annotation';
import {
    AnnotationShapes, AnnotationTags, boxAround, DrawingShape, EditHandles, toPixels, useVisibleAnnotations
} from './annotation-shapes';
import {FrequencyAxis, frequencyAxisWidth, GridLines, TimeAxis} from './axes';
import {type Drawing, type DrawingAction, drawingReducer, emptyDrawing, finish} from './drawing';
import {type Handle, handlesOf, move, reshape} from './editing';
import {SpectrogramImage} from './spectrogram-image';
import type {Tool} from './tools';
import {type Bounds, type Fingers, pan, pinch, type Position, toPoint, type Viewport, zoom} from './viewport';

// Pointers move a little during a click.
const clickDistance = 4;
const closingDistance = 10;
const minDrawingSize = 4;

type SpectrogramProps = {
    fileId: string;
    bounds: Bounds;
    viewport: Viewport;
    onViewportChange: (viewport: Viewport) => void;
    annotations: Annotation[];
    colorOf: (label: string) => string;
    selectedId?: string;
    onSelect: (id?: string) => void;
    tool: Tool;
    /** Of the label for new annotations. Without a label nothing can be drawn. */
    drawingColor?: string;
    onLabelMissing: () => void;
    /** Tells whether the annotation could be saved. */
    onDraw: (points: AnnotationPoint[]) => Promise<boolean>;
    onEdit: (annotation: Annotation, points: AnnotationPoint[]) => void;
    onSeek: (time: number) => void;
    imageFilter: string;
    /** The player moves this element by itself, so that playing audio does not render anything. */
    playbackBarRef: Ref<HTMLDivElement>;
};

/** What the pressed pointer does. */
type Gesture = {x: number; y: number; hasMoved: boolean} & (
    | {type: 'pan'; viewport: Viewport; clicked?: string}
    | {type: 'edit'; annotation: Annotation; from: AnnotationPoint; handle?: Handle}
);

export function Spectrogram({
    fileId, bounds, viewport, onViewportChange, annotations, colorOf, selectedId, onSelect, tool, drawingColor,
    onLabelMissing, onDraw, onEdit, onSeek, imageFilter, playbackBarRef
}: SpectrogramProps) {
    const [measureRef, size] = useElementSize();
    const surface = useRef<SVGSVGElement>(null);
    /** Where the fingers on the screen are, and where they were when the second one came. */
    const fingers = useRef(new Map<number, Position>());
    const [pinchStart, setPinchStart] = useState<{viewport: Viewport; fingers: Fingers}>();
    const [cursor, setCursor] = useState<AnnotationPoint>();
    const [gesture, setGesture] = useState<Gesture>();
    /** The annotation that is being changed, as it would be after releasing the pointer. */
    const [edited, setEdited] = useState<Annotation>();
    /** Outlines on their way to the server. */
    const [saving, setSaving] = useState<AnnotationPoint[][]>([]);

    const drawingTool = tool === 'select' ? undefined : tool;
    const [drawing, dispatch] = useReducer(
        (state: Drawing, action: DrawingAction | {type: 'restore'; drawing: Drawing}) => {
            if (action.type !== 'restore') return drawingReducer(drawingTool, state, action);
            return state.vertices.length > 0 ? state : action.drawing;
        },
        emptyDrawing
    );

    // A new tool starts with a new drawing.
    const [lastTool, setLastTool] = useState(tool);
    if (tool !== lastTool) {
        setLastTool(tool);
        dispatch({type: 'reset'});
    }

    const current = useMemo(
        () => (edited ? annotations.map(annotation => (annotation.id === edited.id ? edited : annotation)) : annotations),
        [annotations, edited]
    );
    const visible = useVisibleAnnotations(current, viewport);
    const selected = visible.find(({id}) => id === selectedId);

    /** Also works outside of the spectrogram, where the pointer can get while it is pressed. */
    const positionOf = ({clientX, clientY}: {clientX: number; clientY: number}) => {
        const area = surface.current!.getBoundingClientRect();
        const limit = (value: number) => Math.min(Math.max(value, 0), 1);
        return {x: limit((clientX - area.left) / area.width), y: limit((clientY - area.top) / area.height)};
    };
    const pointOf = (event: {clientX: number; clientY: number}) => toPoint(positionOf(event), viewport);

    const distance = (a: AnnotationPoint, b: AnnotationPoint) => {
        const [[ax, ay], [bx, by]] = toPixels([a, b], viewport, size);
        return Math.hypot(ax - bx, ay - by);
    };

    const accept = async (finished: Drawing) => {
        const points = drawingTool && finish(drawingTool, finished);
        dispatch({type: 'reset'});
        if (!points) return;
        const {left, right, top, bottom} = boxAround(toPixels(points, viewport, size));
        if (right - left < minDrawingSize || bottom - top < minDrawingSize) return;

        setSaving(outlines => [...outlines, points]);
        const isSaved = await onDraw(points);
        setSaving(outlines => outlines.filter(outline => outline !== points));
        if (!isSaved) dispatch({type: 'restore', drawing: finished});
    };

    const cancel = () => {
        dispatch({type: 'reset'});
        setGesture(undefined);
        setEdited(undefined);
        if (drawing.vertices.length === 0 && !gesture) onSelect(undefined);
    };

    useHotkeys({
        // Without a drawing it still presses buttons.
        Enter: drawing.vertices.length > 0 ? () => void accept(drawing) : undefined,
        Escape: cancel
    });

    const handleWheel = useEffectEvent((event: WheelEvent) => {
        const {ctrlKey, metaKey, shiftKey, altKey} = event;
        // Some browsers count in lines.
        const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
        // Browsers turn the wheel sideways while shift is pressed.
        const delta = (event.deltaY || event.deltaX) * unit;
        const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);

        if (ctrlKey || metaKey) {
            // Limited, because a mouse wheel sends large steps and a touchpad many small ones.
            const factor = Math.exp(Math.min(Math.max(delta, -50), 50) * 0.005);
            onViewportChange(zoom(viewport, factor, positionOf(event), shiftKey ? 'frequency' : 'time', bounds));
        } else if (altKey && shiftKey) {
            onViewportChange(pan(viewport, 0, -delta / size.height, bounds));
        } else if (shiftKey || altKey || isSideways) {
            onViewportChange(pan(viewport, (isSideways ? event.deltaX * unit : delta) / size.width, 0, bounds));
        } else {
            return; // The page scrolls as usual.
        }
        event.preventDefault();
    });

    // React could not prevent scrolling, because its listener is passive.
    useEffect(() => {
        const element = surface.current!;
        const listener = (event: WheelEvent) => handleWheel(event);
        element.addEventListener('wheel', listener, {passive: false});
        // Two fingers never scroll the page. One finger still does.
        const keepPage = (event: TouchEvent) => {
            if (event.touches.length > 1 && event.cancelable) event.preventDefault();
        };
        element.addEventListener('touchmove', keepPage, {passive: false});
        return () => {
            element.removeEventListener('wheel', listener);
            element.removeEventListener('touchmove', keepPage);
        };
    }, []);

    const pressTool = (point: AnnotationPoint) => {
        if (!drawingColor) {
            onLabelMissing();
            return;
        }
        const {vertices} = drawing;
        if (drawingTool === 'polygon' && vertices.length > 0) {
            // The second press of a double click finishes the outline as well.
            const isRepeated = distance(vertices.at(-1)!, point) < clickDistance;
            if (vertices.length > 2 && (isRepeated || distance(vertices[0], point) < closingDistance)) {
                void accept(drawing);
                return;
            }
            if (isRepeated) return;
        }
        dispatch({type: 'press', point});
    };

    const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
        const isPanning = event.button === 1 || (event.button === 0 && event.altKey);
        if (event.button !== 0 && !isPanning) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        if (event.pointerType === 'touch') {
            fingers.current.set(event.pointerId, positionOf(event));
            if (fingers.current.size > 1) {
                dispatch({type: 'retract'});
                setGesture(undefined);
                setEdited(undefined);
                if (fingers.current.size === 2) {
                    setPinchStart({viewport, fingers: [...fingers.current.values()] as Fingers});
                }
                return;
            }
        }
        const start = {x: event.clientX, y: event.clientY, hasMoved: false};
        const point = pointOf(event);

        if (!isPanning && drawingTool) {
            pressTool(point);
            return;
        }

        const target = event.target as Element;
        const clicked = target.closest('[data-annotation]')?.getAttribute('data-annotation') ?? undefined;
        const handle = target.closest('[data-handle]')?.getAttribute('data-handle');
        if (!isPanning && selected?.isOwned && (handle || clicked === selected.id)) {
            setGesture({
                ...start,
                type: 'edit',
                annotation: selected,
                from: point,
                handle: handle ? handlesOf(selected.points)[Number(handle)] : undefined
            });
        } else {
            setGesture({...start, type: 'pan', viewport, clicked: drawingTool ? selectedId : clicked});
        }
    };

    const hasMoved = ({x, y, hasMoved: before}: Gesture, event: PointerEvent) =>
        before || Math.hypot(event.clientX - x, event.clientY - y) >= clickDistance;

    const editTo = (point: AnnotationPoint, {annotation, handle, from}: Gesture & {type: 'edit'}) =>
        handle ? reshape(annotation.points, handle, point) : move(annotation.points, from, point, bounds);

    const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
        if (fingers.current.has(event.pointerId)) fingers.current.set(event.pointerId, positionOf(event));
        if (pinchStart) {
            if (fingers.current.size === 2) {
                const now = [...fingers.current.values()] as Fingers;
                onViewportChange(pinch(pinchStart.viewport, pinchStart.fingers, now, bounds));
            }
            return;
        }
        const point = pointOf(event);
        setCursor(point);
        if (!gesture) {
            dispatch({type: 'move', point});
            return;
        }
        if (!hasMoved(gesture, event)) return;
        if (!gesture.hasMoved) setGesture({...gesture, hasMoved: true});

        if (gesture.type === 'edit') {
            setEdited({...gesture.annotation, points: editTo(point, gesture)});
        } else {
            const byTime = (gesture.x - event.clientX) / size.width;
            const byFrequency = (event.clientY - gesture.y) / size.height;
            onViewportChange(pan(gesture.viewport, byTime, byFrequency, bounds));
        }
    };

    /** Tells whether the finger was one of two. The last one does nothing until it is lifted as well. */
    const liftFinger = ({pointerId}: PointerEvent) => {
        fingers.current.delete(pointerId);
        if (pinchStart && fingers.current.size === 0) setPinchStart(undefined);
        return pinchStart !== undefined;
    };

    const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
        if (liftFinger(event)) return;
        const point = pointOf(event);
        if (gesture) {
            setGesture(undefined);
            setEdited(undefined);
            const isClick = !hasMoved(gesture, event);
            if (gesture.type === 'pan' && isClick) onSelect(gesture.clicked);
            if (gesture.type === 'edit' && !isClick) onEdit(gesture.annotation, editTo(point, gesture));
        } else if (drawing.isPressed && drawingTool !== 'polygon') {
            void accept(drawingReducer(drawingTool, drawing, {type: 'move', point}));
        } else {
            dispatch({type: 'release', point});
        }
    };

    const handlePointerCancel = (event: PointerEvent) => {
        if (liftFinger(event)) return;
        setGesture(undefined);
        setEdited(undefined);
        if (drawingTool !== 'polygon') dispatch({type: 'reset'});
    };

    const shapes = {annotations: visible, viewport, size, selectedId, colorOf};

    return (
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: `${frequencyAxisWidth}px minmax(0, 1fr)`,
                gridTemplateRows: 'minmax(0, 1fr) auto',
                flex: 1,
                minHeight: 320
            }}
        >
            <FrequencyAxis viewport={viewport} length={size.height} cursor={cursor?.frequency}/>
            <Box ref={measureRef} sx={{position: 'relative', overflow: 'hidden', borderRadius: 1, ml: '2px'}}>
                <SpectrogramImage
                    fileId={fileId}
                    bounds={bounds}
                    viewport={viewport}
                    width={size.width}
                    height={size.height}
                    filter={imageFilter}
                />
                <Box
                    component="svg"
                    ref={surface}
                    role="img"
                    aria-label="Spectrogram"
                    sx={{
                        position: 'absolute', inset: 0, width: '100%', height: '100%', userSelect: 'none',
                        cursor: drawingTool ? 'crosshair' : gesture?.hasMoved ? 'grabbing' : 'grab',
                        // Fingers can still scroll the page up and down where nothing is drawn.
                        touchAction: drawingTool ? 'none' : 'pan-y',
                        '& g:hover > .annotation-outline': {fillOpacity: 0.18},
                        '@media (pointer: coarse)': {'& .handle-area': {strokeWidth: 20}}
                    }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onPointerLeave={() => setCursor(undefined)}
                    // Browsers start to scroll with the middle button otherwise.
                    onMouseDown={event => event.button === 1 && event.preventDefault()}
                    onContextMenu={event => {
                        event.preventDefault();
                        if (drawing.vertices.length > 0) void accept(drawing);
                    }}
                >
                    <GridLines viewport={viewport} {...size}/>
                    <AnnotationShapes {...shapes} isSelectable={!drawingTool}/>
                    {saving.map((points, index) => (
                        <polygon
                            key={index}
                            points={toPixels(points, viewport, size).join(' ')}
                            fill={drawingColor}
                            fillOpacity={0.05}
                            stroke={drawingColor}
                            strokeWidth={1.5}
                            pointerEvents="none"
                        />
                    ))}
                    {selected?.isOwned && !drawingTool && (
                        <EditHandles points={selected.points} viewport={viewport} size={size}/>
                    )}
                    {drawingTool && drawingColor && (
                        <DrawingShape {...{drawing, viewport, size}} tool={drawingTool} color={drawingColor}/>
                    )}
                </Box>
                <AnnotationTags {...shapes}/>
                <Box
                    ref={playbackBarRef}
                    data-testid="playback-bar"
                    sx={{
                        position: 'absolute', top: 0, bottom: 0, width: 2, ml: '-1px', bgcolor: '#fff',
                        boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.5)', pointerEvents: 'none'
                    }}
                />
            </Box>
            <span/>
            <Box sx={{ml: '2px'}}>
                <TimeAxis viewport={viewport} length={size.width} cursor={cursor?.time} onSeek={onSeek}/>
            </Box>
        </Box>
    );
}
