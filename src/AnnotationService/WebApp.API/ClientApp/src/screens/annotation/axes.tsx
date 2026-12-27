import {Box} from '@mui/material';
import {memo, type PointerEvent} from 'react';
import {formatFrequency, formatTime, frequencyTicks, type Tick, timeTicks} from './axis';
import {toPosition, type Viewport} from './viewport';

export const frequencyAxisWidth = 60;
export const timeAxisHeight = 26;

type AxisProps = {
    viewport: Viewport;
    /** In pixels, along the axis. */
    length: number;
    /** What the pointer is at. */
    cursor?: number;
};

const percent = (share: number) => `${share * 100}%`;
const leftOf = (time: number, viewport: Viewport) => percent(toPosition({time, frequency: 0}, viewport).x);
const topOf = (frequency: number, viewport: Viewport) => percent(toPosition({time: 0, frequency}, viewport).y);

const cursorStyle = {
    bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 0.75, px: 0.5, zIndex: 1, lineHeight: '18px'
};
const axisStyle = {
    position: 'relative', fontSize: 11, color: 'text.secondary', whiteSpace: 'nowrap', userSelect: 'none',
    fontVariantNumeric: 'tabular-nums'
};

/** A click tells the time below the pointer. */
export function TimeAxis({viewport, length, cursor, onSeek}: AxisProps & {onSeek: (time: number) => void}) {
    const digits = viewport.maxT - viewport.minT < 2 ? 3 : 2;
    const seek = (event: PointerEvent<HTMLElement>) => {
        const {left, width} = event.currentTarget.getBoundingClientRect();
        onSeek(viewport.minT + (event.clientX - left) / width * (viewport.maxT - viewport.minT));
    };

    return (
        <Box
            title="Click to play from here"
            data-testid="time-axis"
            sx={{...axisStyle, height: timeAxisHeight, cursor: 'pointer'}}
            onPointerDown={seek}
        >
            {timeTicks({min: viewport.minT, max: viewport.maxT}, length).map(({value, label}) => (
                <Box
                    key={label}
                    sx={{position: 'absolute', borderLeft: 1, borderColor: 'text.disabled', height: 6}}
                    style={{left: leftOf(value, viewport)}}
                >
                    <Box sx={{position: 'absolute', top: 6, transform: 'translateX(-50%)'}}>{label}</Box>
                </Box>
            ))}
            {cursor !== undefined && (
                <Box
                    sx={{...cursorStyle, position: 'absolute', top: 5, transform: 'translateX(-50%)'}}
                    // Stays completely visible at both ends.
                    style={{left: `clamp(28px, ${leftOf(cursor, viewport)}, calc(100% - 28px))`}}
                >
                    {formatTime(cursor, digits)}
                </Box>
            )}
        </Box>
    );
}

export function FrequencyAxis({viewport, length, cursor}: AxisProps) {
    return (
        <Box sx={{...axisStyle, width: frequencyAxisWidth}} data-testid="frequency-axis">
            {frequencyTicks({min: viewport.minF, max: viewport.maxF}, length).map(({value, label}) => (
                <Box
                    key={label}
                    sx={{position: 'absolute', right: 0, borderTop: 1, borderColor: 'text.disabled', width: 6}}
                    style={{top: topOf(value, viewport)}}
                >
                    <Box sx={{position: 'absolute', right: 10, transform: 'translateY(-50%)'}}>{label}</Box>
                </Box>
            ))}
            {cursor !== undefined && (
                <Box
                    sx={{...cursorStyle, position: 'absolute', right: 2, transform: 'translateY(-50%)'}}
                    style={{top: `clamp(9px, ${topOf(cursor, viewport)}, calc(100% - 9px))`}}
                >
                    {formatFrequency(cursor, 2)}
                </Box>
            )}
        </Box>
    );
}

type GridProps = {viewport: Viewport; width: number; height: number};

/** Continues the ticks of both axes through the picture. */
export const GridLines = memo(function GridLines({viewport, width, height}: GridProps) {
    const x = ({value}: Tick) => toPosition({time: value, frequency: 0}, viewport).x * width;
    const y = ({value}: Tick) => toPosition({time: 0, frequency: value}, viewport).y * height;

    return (
        <g stroke="#fff" strokeOpacity={0.12} pointerEvents="none" style={{mixBlendMode: 'difference'}}>
            {timeTicks({min: viewport.minT, max: viewport.maxT}, width).map(tick => (
                <line key={tick.label} x1={x(tick)} x2={x(tick)} y2={height}/>
            ))}
            {frequencyTicks({min: viewport.minF, max: viewport.maxF}, height).map(tick => (
                <line key={tick.label} y1={y(tick)} y2={y(tick)} x2={width}/>
            ))}
        </g>
    );
});
