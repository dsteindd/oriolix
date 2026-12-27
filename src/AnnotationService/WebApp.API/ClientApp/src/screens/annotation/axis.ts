import {toMel, type Range} from './viewport';

const timeSteps = [
    0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200
];
const frequencySteps = [50_000, 20_000, 10_000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10];

export type Tick = {value: number; label: string};

/** Round times that are at least the given number of pixels apart. */
export function timeTicks({min, max}: Range, width: number, minDistance = 90): Tick[] {
    if (width <= 0) return [];
    const smallest = (max - min) / width * minDistance;
    const step = timeSteps.find(candidate => candidate >= smallest) ?? timeSteps.at(-1)!;
    const digits = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));

    const ticks: Tick[] = [];
    // Counts in steps, because adding them up would add up their rounding errors as well.
    for (let i = Math.ceil(min / step - 1e-6); i * step <= max + step * 1e-6; i++) {
        ticks.push({value: i * step, label: formatTime(i * step, digits)});
    }
    return ticks;
}

/**
 * Round frequencies that are at least the given number of pixels apart. The mel scale is wide at the bottom and narrow
 * at the top, so the gaps between large steps are filled with smaller ones where there is room.
 */
export function frequencyTicks({min, max}: Range, height: number, minDistance = 26): Tick[] {
    if (height <= 0) return [];
    const position = (frequency: number) => (toMel(frequency) - toMel(min)) / (toMel(max) - toMel(min)) * height;
    const values: number[] = [];

    for (const step of frequencySteps) {
        for (let value = Math.ceil(min / step) * step; value <= max; value += step) {
            // From here on this step is too small. A single value of it would only look odd between larger ones.
            if (position(value + step) - position(value) < minDistance / 2) break;
            if (values.every(other => Math.abs(position(other) - position(value)) >= minDistance)) values.push(value);
        }
    }
    return values.sort((a, b) => a - b).map(value => ({value, label: formatFrequency(value)}));
}

/** 1:02.50, or 1:00:02.50 from an hour on. */
export function formatTime(seconds: number, digits = 2): string {
    // Rounded first, so that 59.999 does not become 0:60.00.
    const units = Math.round(seconds * 10 ** digits);
    const wholeSeconds = Math.floor(units / 10 ** digits);
    const fraction = digits > 0 ? `.${String(units % 10 ** digits).padStart(digits, '0')}` : '';
    const two = (value: number) => String(value).padStart(2, '0');

    const hours = Math.floor(wholeSeconds / 3600);
    const minutes = Math.floor(wholeSeconds / 60) % 60;
    return `${hours > 0 ? `${hours}:${two(minutes)}` : minutes}:${two(wholeSeconds % 60)}${fraction}`;
}

export function formatFrequency(hertz: number, digits?: number): string {
    if (hertz < 1000 && digits === undefined) return `${Math.round(hertz)} Hz`;
    return `${digits === undefined ? hertz / 1000 : (hertz / 1000).toFixed(digits)} kHz`;
}
