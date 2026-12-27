import type {AnnotationPoint} from '../../models/annotation';

/** The visible section of a spectrogram, in seconds and hertz. */
export type Viewport = {
    minT: number;
    maxT: number;
    minF: number;
    maxF: number;
};

/** How far the spectrogram reaches. Both start at 0. */
export type Bounds = {
    duration: number;
    maxFrequency: number;
};

export type Range = {min: number; max: number};
export type Axes = 'time' | 'frequency' | 'both';

/** A position relative to the visible section: 0, 0 is top left and 1, 1 is bottom right. */
export type Position = {x: number; y: number};

// Longer sections cannot be told apart on the screen and take long to load.
const maxVisibleTime = 60;
const minVisibleTime = 0.05;
const minVisibleMels = 20;
const initialVisibleTime = 10;

/** The frequency axis is a mel scale, on which equal distances sound equally far apart. */
export const toMel = (hertz: number) => 2595 * Math.log10(1 + hertz / 700);
export const toHertz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);

export function initialViewport({duration, maxFrequency}: Bounds): Viewport {
    return {minT: 0, maxT: Math.min(initialVisibleTime, duration), minF: 0, maxF: maxFrequency};
}

export function toPosition({time, frequency}: AnnotationPoint, {minT, maxT, minF, maxF}: Viewport): Position {
    const top = toMel(maxF);
    return {
        x: (time - minT) / (maxT - minT),
        y: (top - toMel(frequency)) / (top - toMel(minF))
    };
}

export function toPoint({x, y}: Position, {minT, maxT, minF, maxF}: Viewport): AnnotationPoint {
    const top = toMel(maxF);
    return {
        time: minT + x * (maxT - minT),
        frequency: toHertz(top - y * (top - toMel(minF)))
    };
}

/** Moves the section by a fraction of its size, later and higher if the fraction is positive. */
export function pan(viewport: Viewport, byTime: number, byFrequency: number, bounds: Bounds): Viewport {
    const {time, mel} = ranges(viewport);
    return fromRanges(
        moveInto(shift(time, byTime * size(time)), bounds.duration),
        moveInto(shift(mel, byFrequency * size(mel)), toMel(bounds.maxFrequency))
    );
}

/** Scales the section. What is at the given position stays there, unless the section reaches the bounds. */
export function zoom(viewport: Viewport, factor: number, at: Position, axes: Axes, bounds: Bounds): Viewport {
    const {time, mel} = ranges(viewport);
    const maxMel = toMel(bounds.maxFrequency);
    return fromRanges(
        axes === 'frequency' ? time : scale(time, factor, at.x, bounds.duration, minVisibleTime, maxVisibleTime),
        axes === 'time' ? mel : scale(mel, factor, 1 - at.y, maxMel, minVisibleMels, maxMel)
    );
}

/** Moves the section to a new start, as far as the recording goes. */
export function startAt(viewport: Viewport, start: number, {duration}: Bounds): Viewport {
    const {min, max} = moveInto({min: start, max: start + viewport.maxT - viewport.minT}, duration);
    return {...viewport, minT: min, maxT: max};
}

export type Fingers = [Position, Position];

/** Keeps what was below two fingers below them while they move. */
export function pinch(viewport: Viewport, from: Fingers, to: Fingers, bounds: Bounds): Viewport {
    const spread = ([a, b]: Fingers, axis: 'x' | 'y') => Math.abs(a[axis] - b[axis]);
    const middle = ([a, b]: Fingers): Position => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
    const start = middle(from);
    const end = middle(to);

    // Fingers above each other say nothing about the time, and those next to each other nothing about the frequency.
    const axes: Axes = spread(from, 'y') < spread(from, 'x') / 2 ? 'time'
        : spread(from, 'x') < spread(from, 'y') / 2 ? 'frequency'
            : 'both';
    const length = (fingers: Fingers) => (axes === 'both'
        ? Math.hypot(spread(fingers, 'x'), spread(fingers, 'y'))
        : spread(fingers, axes === 'time' ? 'x' : 'y'));

    const zoomed = zoom(viewport, length(from) / Math.max(length(to), 0.01), start, axes, bounds);
    return pan(zoomed, start.x - end.x, end.y - start.y, bounds);
}

/** Makes a range at least as wide as given, with its content in the middle if the bounds allow that. */
export function widen({min, max}: Range, width: number, limit: number): Range {
    const padding = Math.max(0, (width - (max - min)) / 2);
    return moveInto({min: min - padding, max: max + padding}, limit);
}

/** Moves a section to a range that is not completely visible. It only gets longer if the range does not fit. */
export function reveal(viewport: Viewport, {min, max}: Range, {duration}: Bounds): Viewport {
    const {minT, maxT} = viewport;
    if (min >= minT && max <= maxT) return viewport;
    const width = Math.min(Math.max(maxT - minT, 1.5 * (max - min)), maxVisibleTime);
    const middle = (min + max) / 2;
    const time = widen({min: middle, max: middle}, width, duration);
    return {...viewport, minT: time.min, maxT: time.max};
}

export const timeRange = (points: AnnotationPoint[]) => rangeOf(points, 'time');
export const frequencyRange = (points: AnnotationPoint[]) => rangeOf(points, 'frequency');

function rangeOf(points: AnnotationPoint[], key: keyof AnnotationPoint): Range {
    let min = Infinity;
    let max = -Infinity;
    for (const point of points) {
        min = Math.min(min, point[key]);
        max = Math.max(max, point[key]);
    }
    return {min, max};
}

const size = ({min, max}: Range) => max - min;
const shift = ({min, max}: Range, by: number): Range => ({min: min + by, max: max + by});

function moveInto(range: Range, limit: number): Range {
    const width = Math.min(size(range), limit);
    const min = Math.min(Math.max(range.min, 0), limit - width);
    return {min, max: min + width};
}

function scale(range: Range, factor: number, at: number, limit: number, minSize: number, maxSize: number): Range {
    const width = Math.min(Math.max(size(range) * factor, minSize), maxSize, limit);
    const min = range.min + at * (size(range) - width);
    return moveInto({min, max: min + width}, limit);
}

function ranges({minT, maxT, minF, maxF}: Viewport) {
    return {time: {min: minT, max: maxT}, mel: {min: toMel(minF), max: toMel(maxF)}};
}

function fromRanges(time: Range, mel: Range): Viewport {
    return {minT: time.min, maxT: time.max, minF: toHertz(mel.min), maxF: toHertz(mel.max)};
}
