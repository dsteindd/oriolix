import {expect, it} from 'vitest';
import {colorMaps, type ColorMapName, colorTable} from './color-map';

const luminance = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

it('spreads the colors over the chosen levels', () => {
    const table = colorTable('night', [50, 150]);
    expect(table).toHaveLength(256);
    expect(table[50]).toEqual([0, 0, 0]);
    expect(table[100][0]).toBeCloseTo(0.5);
    expect(table[150]).toEqual([1, 1, 1]);
    expect(table[255]).toEqual([1, 1, 1]);
    expect(colorTable('night', [80, 80])[81]).toEqual([1, 1, 1]);
});

it.each(Object.keys(colorMaps) as ColorMapName[])('%s gets steadily brighter or darker', name => {
    const values = colorTable(name, [0, 255]).map(luminance);
    const direction = Math.sign(values[255] - values[0]);
    values.slice(1).forEach((value, i) => expect((value - values[i]) * direction).toBeGreaterThan(-1e-6));
});
