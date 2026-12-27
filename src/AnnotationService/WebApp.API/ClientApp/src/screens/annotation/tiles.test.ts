import {describe, expect, it} from 'vitest';
import {levelFor, sectionOf, tilesFor} from './tiles';
import {type Viewport} from './viewport';

const bounds = {duration: 100, maxFrequency: 22050};
const size = {width: 10_000, height: 256, tileWidth: 512};
const all: Viewport = {minT: 0, maxT: 100, minF: 0, maxF: 22050};
const indices = (viewport: Viewport, level: number) => tilesFor(viewport, bounds, size, level).map(tile => tile.index);

describe('tiles', () => {
    it('places a section between the pixels', () => {
        const section = sectionOf({...all, minT: 1.234, maxT: 2.234}, bounds, size, 0);
        expect(section.x).toBeCloseTo(123.4);
        expect(section.width).toBeCloseTo(100);
        expect(sectionOf({...all, minT: 1.234, maxT: 2.234}, bounds, size, 2).x).toBeCloseTo(30.85);
    });

    it('follows the mel scale', () => {
        expect(sectionOf(all, bounds, size, 0)).toMatchObject({y: 0, height: 256});
        // 1000 Hz lies at 25.5% of the mel range up to 22050 Hz.
        const low = sectionOf({...all, maxF: 1000}, bounds, size, 0);
        expect(low.height / 256).toBeCloseTo(0.255, 3);
        expect(low.y + low.height).toBeCloseTo(256);
    });

    it('has at least one pixel for every pixel of the screen', () => {
        expect(levelFor(all, bounds, size, 10_000)).toBe(0);
        expect(levelFor(all, bounds, size, 5001)).toBe(0);
        expect(levelFor(all, bounds, size, 5000)).toBe(1);
        expect(levelFor(all, bounds, size, 1000)).toBe(3);
        expect(levelFor({...all, maxT: 1}, bounds, size, 1000)).toBe(0);
    });

    it('loads what is visible first and then its neighbours', () => {
        expect(indices({...all, minT: 20, maxT: 30}, 0)).toEqual([3, 4, 5, 6, 2]);
        expect(indices({...all, minT: 0, maxT: 1}, 0)).toEqual([0, 1]);
        expect(indices({...all, minT: 99, maxT: 100}, 0)).toEqual([19, 18]);
        expect(indices(all, 5)).toEqual([0]);
    });
});
