import {describe, expect, it} from 'vitest';
import {initialViewport, type Fingers, pan, pinch, reveal, startAt, toPoint, toPosition, type Viewport, widen, zoom} from './viewport';

const bounds = {duration: 100, maxFrequency: 22050};
const viewport: Viewport = {minT: 10, maxT: 20, minF: 1000, maxF: 8000};

const expectClose = (actual: Viewport, expected: Viewport) => {
    for (const key of ['minT', 'maxT', 'minF', 'maxF'] as const) expect(actual[key]).toBeCloseTo(expected[key], 5);
};

describe('viewport', () => {
    it('starts with the first seconds and all frequencies', () => {
        expect(initialViewport(bounds)).toEqual({minT: 0, maxT: 10, minF: 0, maxF: 22050});
        expect(initialViewport({duration: 2, maxFrequency: 8000}).maxT).toBe(2);
    });

    it('converts between positions and points', () => {
        expect(toPosition({time: 10, frequency: 8000}, viewport)).toEqual({x: 0, y: 0});
        expect(toPosition({time: 20, frequency: 1000}, viewport)).toEqual({x: 1, y: 1});

        const point = toPoint({x: 0.3, y: 0.7}, viewport);
        const position = toPosition(point, viewport);
        expect(position.x).toBeCloseTo(0.3);
        expect(position.y).toBeCloseTo(0.7);
    });

    it('keeps the point under the pointer in place while zooming', () => {
        const at = {x: 0.25, y: 0.6};
        const before = toPoint(at, viewport);
        const after = toPoint(at, zoom(viewport, 0.5, at, 'both', bounds));
        expect(after.time).toBeCloseTo(before.time);
        expect(after.frequency).toBeCloseTo(before.frequency);
    });

    it('zooms only the given axis', () => {
        const time = zoom(viewport, 0.5, {x: 0, y: 0}, 'time', bounds);
        expectClose(time, {...viewport, maxT: 15});
        const frequency = zoom(viewport, 0.5, {x: 0, y: 0}, 'frequency', bounds);
        expect([frequency.minT, frequency.maxT]).toEqual([10, 20]);
        expect(frequency.minF).toBeGreaterThan(1000);
    });

    it('never shows more than a minute or something outside of the file', () => {
        const long = {duration: 1000, maxFrequency: 22050};
        const zoomed = zoom({...viewport, minT: 500, maxT: 550}, 10, {x: 0.5, y: 0.5}, 'both', long);
        expectClose(zoomed, {minT: 495, maxT: 555, minF: 0, maxF: 22050});

        const short = zoom({...viewport, minT: 0, maxT: 5}, 10, {x: 1, y: 0}, 'time', {...bounds, duration: 8});
        expectClose(short, {...viewport, minT: 0, maxT: 8});
    });

    it('cannot zoom in endlessly', () => {
        const zoomed = zoom(viewport, 0, {x: 0.5, y: 0.5}, 'both', bounds);
        expect(zoomed.maxT - zoomed.minT).toBeGreaterThan(0);
        expect(zoomed.maxF - zoomed.minF).toBeGreaterThan(0);
    });

    it('keeps its size when it is moved against the bounds', () => {
        expectClose(pan(viewport, 0.5, 0, bounds), {...viewport, minT: 15, maxT: 25});
        expectClose(pan(viewport, -5, 0, bounds), {...viewport, minT: 0, maxT: 10});
        expectClose(pan(viewport, 50, 0, bounds), {...viewport, minT: 90, maxT: 100});
        expect(pan(viewport, 0, 50, bounds).maxF).toBeCloseTo(22050);
        expect(pan(viewport, 0, -50, bounds).minF).toBeCloseTo(0);
    });

    it('widens short ranges within the bounds', () => {
        expect(widen({min: 10, max: 11}, 2, 100)).toEqual({min: 9.5, max: 11.5});
        expect(widen({min: 0, max: 1}, 2, 100)).toEqual({min: 0, max: 2});
        expect(widen({min: 10, max: 15}, 2, 100)).toEqual({min: 10, max: 15});
        expect(widen({min: 0.5, max: 1}, 2, 1)).toEqual({min: 0, max: 1});
    });

    it('only moves to ranges that are not visible', () => {
        expect(reveal(viewport, {min: 12, max: 19}, bounds)).toBe(viewport);
        expectClose(reveal(viewport, {min: 50, max: 52}, bounds), {...viewport, minT: 46, maxT: 56});
        expectClose(reveal(viewport, {min: 98, max: 99}, bounds), {...viewport, minT: 90, maxT: 100});
        expectClose(reveal(viewport, {min: 40, max: 60}, bounds), {...viewport, minT: 35, maxT: 65});
    });

    it('keeps the sound below the fingers', () => {
        const from: Fingers = [{x: 0.4, y: 0.5}, {x: 0.6, y: 0.5}];
        const to: Fingers = [{x: 0.3, y: 0.5}, {x: 0.9, y: 0.5}];
        const zoomed = pinch(viewport, from, to, bounds);
        expect(toPoint(to[0], zoomed).time).toBeCloseTo(toPoint(from[0], viewport).time);
        expect(toPoint(to[1], zoomed).time).toBeCloseTo(toPoint(from[1], viewport).time);
        expect([zoomed.minF, zoomed.maxF]).toEqual([expect.closeTo(viewport.minF), expect.closeTo(viewport.maxF)]);

        const upright = pinch(viewport, [{x: 0.5, y: 0.4}, {x: 0.5, y: 0.6}], [{x: 0.5, y: 0.2}, {x: 0.5, y: 0.8}], bounds);
        expect(upright.maxT - upright.minT).toBeCloseTo(viewport.maxT - viewport.minT);
        expect(upright.maxF - upright.minF).toBeLessThan(viewport.maxF - viewport.minF);
    });

    it('starts at a time as far as the recording goes', () => {
        expect(startAt(viewport, 50, bounds)).toMatchObject({minT: 50, maxT: 60});
        expect(startAt(viewport, 98, bounds)).toMatchObject({minT: 90, maxT: 100});
    });
});
