import type {SpectrogramSize} from '../../models/spectrogram';
import {type Bounds, toMel, type Viewport} from './viewport';

/** One pixel of a tile stands for 2 ** level columns of the spectrogram. */
export type Tile = {level: number; index: number};

/** A section of the spectrogram in the pixels of a level. It usually begins and ends within a pixel. */
type Section = {x: number; y: number; width: number; height: number};

export function sectionOf(viewport: Viewport, bounds: Bounds, size: SpectrogramSize, level: number): Section {
    const pixelsPerSecond = size.width / 2 ** level / bounds.duration;
    const pixelsPerMel = size.height / toMel(bounds.maxFrequency);
    return {
        x: viewport.minT * pixelsPerSecond,
        y: size.height - toMel(viewport.maxF) * pixelsPerMel,
        width: (viewport.maxT - viewport.minT) * pixelsPerSecond,
        height: (toMel(viewport.maxF) - toMel(viewport.minF)) * pixelsPerMel
    };
}

/** The coarsest level that still has a pixel for every pixel of the screen, as far as the spectrogram has them. */
export function levelFor(viewport: Viewport, bounds: Bounds, size: SpectrogramSize, screenWidth: number): number {
    const {width} = sectionOf(viewport, bounds, size, 0);
    return Math.max(0, Math.floor(Math.log2(width / screenWidth)));
}

/** The visible tiles first, then one more on each side, so that they are there when the section moves. */
export function tilesFor(viewport: Viewport, bounds: Bounds, size: SpectrogramSize, level: number): Tile[] {
    const {x, width} = sectionOf(viewport, bounds, size, level);
    const last = Math.ceil(size.width / 2 ** level / size.tileWidth) - 1;
    const from = Math.min(Math.floor(x / size.tileWidth), last);
    const to = Math.min(Math.floor((x + width) / size.tileWidth), last);

    const visible = Array.from({length: to - from + 1}, (_, i) => from + i);
    return [...visible, to + 1, from - 1]
        .filter(index => index >= 0 && index <= last)
        .map(index => ({level, index}));
}
