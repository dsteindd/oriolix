import {memo, type PointerEvent, useRef, useState} from 'react';
import type {Range} from './viewport';

export type Tick = Range & {
    id: string;
    tooltip: string;
    color: string;
    opacity?: number;
};

type TimeLineProps = {
    ticks: Tick[];
    start: number;
    end: number;
    /** In seconds. */
    maxTickWidth: number;
    onTickClick?: (tick: Tick) => void;
    /** A frame around a part of the time line that can be moved. */
    frame?: Range;
    onFrameMove?: (start: number) => void;
};

export function TimeLine({ticks, start, end, maxTickWidth, onTickClick, frame, onFrameMove}: TimeLineProps) {
    const line = useRef<SVGSVGElement>(null);
    // The time between the start of the frame and the pointer that moves it.
    const [grabbedAt, setGrabbedAt] = useState<number>();

    const timeOf = (event: PointerEvent) => {
        const {left, width} = line.current!.getBoundingClientRect();
        return start + (event.clientX - left) / width * (end - start);
    };
    const percent = (duration: number) => `${duration / (end - start) * 100}%`;

    return (
        <svg ref={line} width="100%" height="50" style={{display: 'block', margin: '10px 0'}}>
            <rect width="100%" height="40" y={5} fill="none" stroke="#000"/>
            <Ticks ticks={ticks} start={start} end={end} maxTickWidth={maxTickWidth} onTickClick={onTickClick}/>
            {frame && (
                <rect
                    data-testid="frame"
                    x={percent(frame.min - start)}
                    width={percent(frame.max - frame.min)}
                    height={50}
                    stroke="#000"
                    fillOpacity={0}
                    style={{cursor: 'grab', touchAction: 'none'}}
                    onPointerDown={event => {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setGrabbedAt(timeOf(event) - frame.min);
                    }}
                    onPointerMove={event => {
                        if (grabbedAt !== undefined) onFrameMove?.(timeOf(event) - grabbedAt);
                    }}
                    onPointerUp={() => setGrabbedAt(undefined)}
                    onPointerCancel={() => setGrabbedAt(undefined)}
                />
            )}
        </svg>
    );
}

type TicksProps = Pick<TimeLineProps, 'ticks' | 'start' | 'end' | 'maxTickWidth' | 'onTickClick'>;

/** Separate, because a long recording has many ticks that stay the same while the frame moves. */
const Ticks = memo(function Ticks({ticks, start, end, maxTickWidth, onTickClick}: TicksProps) {
    const percent = (duration: number) => `${duration / (end - start) * 100}%`;

    return ticks
        .filter(({min, max}) => max > start && min < end)
        .map(tick => {
            const width = Math.min(tick.max - tick.min, maxTickWidth);
            return (
                <rect
                    key={tick.id}
                    x={percent((tick.min + tick.max - width) / 2 - start)}
                    y={5}
                    width={percent(width)}
                    height="40"
                    fill={tick.color}
                    fillOpacity={tick.opacity ?? 0.7}
                    stroke="#000"
                    strokeWidth={2}
                    style={{cursor: onTickClick && 'pointer'}}
                    onClick={() => onTickClick?.(tick)}
                >
                    <title>{tick.tooltip}</title>
                </rect>
            );
        });
});
