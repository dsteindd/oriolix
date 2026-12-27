import {describe, expect, it} from 'vitest';
import {type Handle, handlesOf, isRectangle, move, reshape} from './editing';
import {toMel} from './viewport';

const at = (time: number, frequency: number) => ({time, frequency});
const bounds = {duration: 10, maxFrequency: 10_000};
const box = [at(2, 1000), at(2, 3000), at(4, 3000), at(4, 1000)];
const triangle = [at(1, 1000), at(2, 2000), at(3, 1000)];
const freehand = Array.from({length: 30}, (_, i) => at(5 + Math.cos(i / 5), 3000 + 1000 * Math.sin(i / 5)));
const handle = (time?: 'min' | 'max', frequency?: 'min' | 'max') =>
    handlesOf(box).find(h => 'time' in h && h.time === time && h.frequency === frequency) as Handle;

describe('editing', () => {
    it('recognizes rectangles', () => {
        expect(isRectangle(box)).toBe(true);
        expect(isRectangle(triangle)).toBe(false);
        expect(isRectangle([at(2, 1), at(2, 1), at(4, 3), at(4, 3)])).toBe(false);
    });

    it('offers vertices, or the box around outlines that have too many', () => {
        expect(handlesOf(triangle).map(({point}) => point)).toEqual(triangle);
        expect(handlesOf(box)).toHaveLength(8);
        expect(handlesOf(freehand)).toHaveLength(8);
    });

    it('moves an outline within the file', () => {
        const moved = move(box, at(3, 2000), at(4, 2000), bounds);
        expect(moved).toEqual([at(3, 1000), at(3, 3000), at(5, 3000), at(5, 1000)]);
        expect(move(box, at(3, 2000), at(99, 2000), bounds)[2].time).toBe(10);

        const lowest = move(box, at(3, 2000), at(3, 0), bounds);
        expect(lowest[0].frequency).toBeCloseTo(0);
        expect(toMel(lowest[1].frequency)).toBeCloseTo(toMel(3000) - toMel(1000));
        expect(isRectangle(lowest)).toBe(true);
    });

    it('drags sides and corners', () => {
        const wider = reshape(box, handle('max'), at(6, 9999));
        expect(wider).toEqual([at(2, 1000), at(2, 3000), at(6, 3000), at(6, 1000)]);

        const corner = reshape(box, handle('min', 'max'), at(1, 5000));
        expect(corner[1].time).toBe(1);
        expect(corner[1].frequency).toBeCloseTo(5000);
        expect(corner[3]).toEqual(at(4, corner[0].frequency));
        expect(isRectangle(corner)).toBe(true);
    });

    it('cannot turn an outline inside out', () => {
        const [first, , third] = reshape(box, handle('max', 'min'), at(0, 9000));
        expect(third.time).toBeGreaterThan(first.time);
        expect(third.frequency).toBeGreaterThan(first.frequency);
    });

    it('drags a single vertex', () => {
        expect(reshape(triangle, handlesOf(triangle)[1], at(5, 5))).toEqual([triangle[0], at(5, 5), triangle[2]]);
    });
});
