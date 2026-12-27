import {Box} from '@mui/material';
import {memo, type PointerEvent, useRef, useState} from 'react';
import type {Annotation} from '../../models/annotation';
import {frequencyAxisWidth} from './axes';
import {formatTime} from './axis';
import {type Bounds, frequencyRange, type Range, timeRange, toPosition} from './viewport';

const percent = (share: number) => `${share * 100}%`;

type OverviewProps = {
    annotations: Annotation[];
    colorOf: (label: string) => string;
    bounds: Bounds;
    visible: Range;
    /** Moves the visible section to a new start, which can be outside of the recording. */
    onMove: (start: number) => void;
};

/** The whole recording, with a frame around the visible section. Always dark, like the spectrogram. */
export function Overview({annotations, colorOf, bounds, visible, onMove}: OverviewProps) {
    const strip = useRef<HTMLDivElement>(null);
    // The time between the start of the frame and the pointer that moves it.
    const [grabbedAt, setGrabbedAt] = useState<number>();
    const length = visible.max - visible.min;

    const timeOf = (event: PointerEvent) => {
        const {left, width} = strip.current!.getBoundingClientRect();
        return (event.clientX - left) / width * bounds.duration;
    };

    const press = (event: PointerEvent<HTMLElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        const time = timeOf(event);
        const isInFrame = time >= visible.min && time <= visible.max;
        setGrabbedAt(isInFrame ? time - visible.min : length / 2);
        if (!isInFrame) onMove(time - length / 2);
    };

    return (
        <Box sx={{display: 'flex', alignItems: 'center', fontSize: 11, color: 'text.secondary'}}>
            <Box sx={{width: frequencyAxisWidth, flex: 'none', pr: 1.25, textAlign: 'right'}}>
                {formatTime(bounds.duration, 0)}
            </Box>
            <Box
                ref={strip}
                title="The whole recording. Click or drag to move."
                data-testid="overview"
                sx={{
                    position: 'relative', flex: 1, height: 44, ml: '2px', overflow: 'hidden', borderRadius: 1,
                    bgcolor: '#161d2b', cursor: grabbedAt === undefined ? 'pointer' : 'grabbing',
                    touchAction: 'pan-y'
                }}
                onPointerDown={press}
                onPointerMove={event => {
                    if (grabbedAt !== undefined) onMove(timeOf(event) - grabbedAt);
                }}
                onPointerUp={() => setGrabbedAt(undefined)}
                onPointerCancel={() => setGrabbedAt(undefined)}
            >
                <Marks annotations={annotations} colorOf={colorOf} bounds={bounds}/>
                <Box
                    data-testid="frame"
                    sx={{
                        position: 'absolute', top: 0, bottom: 0, minWidth: 6, border: '2px solid #f5b82e',
                        borderRadius: 1, bgcolor: 'rgba(245, 184, 46, 0.14)', pointerEvents: 'none'
                    }}
                    style={{left: percent(visible.min / bounds.duration), width: percent(length / bounds.duration)}}
                />
            </Box>
        </Box>
    );
}

type MarksProps = Pick<OverviewProps, 'annotations' | 'colorOf' | 'bounds'>;

/** Separate, because a long recording has many annotations that stay the same while the frame moves. */
const Marks = memo(function Marks({annotations, colorOf, bounds}: MarksProps) {
    const whole = {minT: 0, maxT: bounds.duration, minF: 0, maxF: bounds.maxFrequency};

    return (
        <svg width="100%" height="100%" style={{display: 'block'}} aria-hidden>
            {annotations.map(({id, points, primaryLabel}) => {
                const time = timeRange(points);
                const frequency = frequencyRange(points);
                const start = toPosition({time: time.min, frequency: frequency.max}, whole);
                const end = toPosition({time: time.max, frequency: frequency.min}, whole);
                const color = colorOf(primaryLabel.name);
                return (
                    // The stroke keeps short sounds visible.
                    <rect
                        key={id}
                        x={percent(start.x)}
                        y={percent(start.y)}
                        width={percent(Math.max(0, end.x - start.x))}
                        height={percent(Math.max(0, end.y - start.y))}
                        fill={color}
                        stroke={color}
                        strokeWidth={2}
                        opacity={0.85}
                    />
                );
            })}
        </svg>
    );
});
