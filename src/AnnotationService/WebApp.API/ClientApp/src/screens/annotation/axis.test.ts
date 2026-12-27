import {describe, expect, it} from 'vitest';
import {formatFrequency, formatTime, frequencyTicks, timeTicks} from './axis';
import {toMel} from './viewport';

const labels = (ticks: {label: string}[]) => ticks.map(({label}) => label);

describe('axes', () => {
    it('uses round times that fit', () => {
        expect(labels(timeTicks({min: 0, max: 5}, 500))).toEqual(['0:00', '0:01', '0:02', '0:03', '0:04', '0:05']);
        expect(labels(timeTicks({min: 59.93, max: 60.11}, 300))).toEqual(['1:00.0', '1:00.1']);
        expect(labels(timeTicks({min: 3500, max: 3700}, 250))).toEqual(['1:00:00']);
        expect(timeTicks({min: 0, max: 5}, 0)).toEqual([]);
    });

    it('fills the wide part of the mel scale with smaller steps', () => {
        const range = {min: 0, max: 22050};
        const ticks = frequencyTicks(range, 400);
        expect(labels(ticks)).toContain('10 kHz');
        expect(labels(ticks)).toContain('500 Hz');
        expect(labels(frequencyTicks(range, 660))).not.toContain('17.3 kHz');

        const positions = ticks.map(({value}) => toMel(value) / toMel(range.max) * 400);
        positions.slice(1).forEach((position, i) => expect(position - positions[i]).toBeGreaterThanOrEqual(26));
    });

    it('finds frequencies in small sections', () => {
        expect(frequencyTicks({min: 4010, max: 4190}, 300).length).toBeGreaterThan(2);
    });

    it('formats times and frequencies', () => {
        expect(formatTime(3.5)).toBe('0:03.50');
        expect(formatTime(59.999)).toBe('1:00.00');
        expect(formatTime(3725.25, 1)).toBe('1:02:05.3');
        expect(formatFrequency(1500)).toBe('1.5 kHz');
        expect(formatFrequency(440)).toBe('440 Hz');
        expect(formatFrequency(440, 2)).toBe('0.44 kHz');
    });
});
