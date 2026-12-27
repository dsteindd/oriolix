import type {AnnotationPoint as Point} from '../../models/annotation';
import {type Bounds, frequencyRange, type Range, timeRange, toHertz, toMel} from './viewport';

// Freehand outlines have too many vertices to move them one by one.
const maxVertexHandles = 16;
// Keeps an outline from being turned inside out.
const minDuration = 0.001;
const minMels = 1;

type Side = 'min' | 'max' | undefined;

/** Something to drag: a vertex, or a side or corner of the box around the outline. */
export type Handle = {point: Point} & ({vertex: number} | {time: Side; frequency: Side});

const melRange = (points: Point[]): Range => {
    const {min, max} = frequencyRange(points);
    return {min: toMel(min), max: toMel(max)};
};

export function isRectangle(points: Point[]): boolean {
    if (points.length !== 4) return false;
    const time = timeRange(points);
    const frequency = frequencyRange(points);
    const corners = new Set(points.map(point => `${point.time} ${point.frequency}`));
    return corners.size === 4 && points.every(point =>
        (point.time === time.min || point.time === time.max)
        && (point.frequency === frequency.min || point.frequency === frequency.max));
}

export function handlesOf(points: Point[]): Handle[] {
    if (points.length <= maxVertexHandles && !isRectangle(points)) {
        return points.map((point, vertex) => ({point, vertex}));
    }

    const time = timeRange(points);
    const mel = melRange(points);
    const sides: Side[] = ['min', undefined, 'max'];
    const at = (range: Range, side: Side) => (side ? range[side] : (range.min + range.max) / 2);
    return sides
        .flatMap(t => sides.map(f => ({
            point: {time: at(time, t), frequency: toHertz(at(mel, f))},
            time: t,
            frequency: f
        })))
        .filter(handle => handle.time || handle.frequency);
}

/** Moves the outline as far as the file reaches. Its height on the mel scale stays the same. */
export function move(points: Point[], from: Point, to: Point, bounds: Bounds): Point[] {
    const byTime = limit(to.time - from.time, timeRange(points), bounds.duration);
    const byMel = limit(toMel(to.frequency) - toMel(from.frequency), melRange(points), toMel(bounds.maxFrequency));
    return points.map(({time, frequency}) => ({
        time: time + byTime,
        frequency: byMel === 0 ? frequency : toHertz(toMel(frequency) + byMel)
    }));
}

/** Drags a handle to a point. Everything in between is stretched. */
export function reshape(points: Point[], handle: Handle, to: Point): Point[] {
    if ('vertex' in handle) return points.map((point, index) => (index === handle.vertex ? to : point));

    const scaleTime = scale(timeRange(points), handle.time, to.time, minDuration);
    const scaleMel = scale(melRange(points), handle.frequency, toMel(to.frequency), minMels);
    return points.map(({time, frequency}) => ({
        time: scaleTime ? scaleTime(time) : time,
        frequency: scaleMel ? toHertz(scaleMel(toMel(frequency))) : frequency
    }));
}

const limit = (by: number, {min, max}: Range, end: number) => Math.min(Math.max(by, -min), end - max);

function scale({min, max}: Range, side: Side, to: number, minSize: number) {
    if (!side || max === min) return undefined;
    const newMin = side === 'min' ? Math.min(to, max - minSize) : min;
    const newMax = side === 'max' ? Math.max(to, min + minSize) : max;
    // Corners get exactly the same value, so that a rectangle stays one.
    return (value: number) =>
        value === min ? newMin : value === max ? newMax : newMin + (value - min) / (max - min) * (newMax - newMin);
}
