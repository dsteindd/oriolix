import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import type {SpectrogramSize} from '../../models/spectrogram';
import {useGetSpectrogramQuery} from '../../services/api';
import {type LoadedTile, TileCache} from './tile-cache';
import {levelFor, sectionOf, tilesFor} from './tiles';
import type {Bounds, Viewport} from './viewport';

// Finer tiles than needed are only useful until the right ones have been loaded.
const maxFinerLevels = 2;

type SpectrogramImageProps = {
    fileId: string;
    bounds: Bounds;
    viewport: Viewport;
    /** Size on the screen in CSS pixels. */
    width: number;
    height: number;
    filter?: string;
};

/**
 * Draws the visible section from tiles, whose position in the spectrogram is known exactly. It is drawn together with
 * the annotations in every frame, no matter which tiles are still missing, so the two cannot drift apart.
 */
export function SpectrogramImage({fileId, filter, ...section}: SpectrogramImageProps) {
    const {data: size, isError} = useGetSpectrogramQuery(fileId);

    return (
        <div style={{position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#000', filter}}>
            {size && section.width > 0 && <TileCanvas key={fileId} fileId={fileId} size={size} {...section}/>}
            {isError && <FailureMessage/>}
        </div>
    );
}

type TileCanvasProps = Omit<SpectrogramImageProps, 'filter'> & {size: SpectrogramSize};

function TileCanvas({fileId, bounds, viewport, width, height, size}: TileCanvasProps) {
    const canvas = useRef<HTMLCanvasElement>(null);
    // A new object for every tile that arrives, which makes the canvas draw again.
    const [progress, setProgress] = useState({hasFailed: false});
    const [cache] = useState(() => new TileCache(fileId, hasFailed => setProgress({hasFailed})));

    const pixelWidth = Math.round(width * window.devicePixelRatio);
    const pixelHeight = Math.round(height * window.devicePixelRatio);
    const level = levelFor(viewport, bounds, size, pixelWidth);

    useEffect(() => cache.request(tilesFor(viewport, bounds, size, level)), [cache, viewport, bounds, size, level]);
    useEffect(() => () => cache.request([]), [cache]);

    // Before the browser paints, so that the annotations never get ahead.
    useLayoutEffect(() => {
        const context = canvas.current!.getContext('2d')!;
        context.clearRect(0, 0, pixelWidth, pixelHeight);
        for (const [tileLevel, tiles] of byLevel(cache.tiles, level)) {
            const {x, y, ...visible} = sectionOf(viewport, bounds, size, tileLevel);
            const inSection = tiles.filter(({index}) =>
                (index + 1) * size.tileWidth > x && index * size.tileWidth < x + visible.width);
            if (inSection.length === 0) continue;

            // Joined first, because scaling every tile on its own would leave visible seams.
            const {strip, start} = join(inSection, size);
            const scaleX = pixelWidth / visible.width;
            const scaleY = pixelHeight / visible.height;
            context.drawImage(
                strip, (start - x) * scaleX, -y * scaleY, strip.width * scaleX, strip.height * scaleY);
        }
    }, [cache, progress, viewport, bounds, size, level, pixelWidth, pixelHeight]);

    return (
        <>
            <canvas
                ref={canvas}
                width={pixelWidth}
                height={pixelHeight}
                style={{position: 'absolute', width: '100%', height: '100%'}}
            />
            {progress.hasFailed && <FailureMessage/>}
        </>
    );
}

function FailureMessage() {
    return <p style={{position: 'absolute', color: '#fff', padding: 8}}>The spectrogram could not be loaded.</p>;
}

/** In the order in which they have to be drawn: the level that fits the screen covers all others. */
function byLevel(tiles: Iterable<LoadedTile>, level: number): [number, LoadedTile[]][] {
    const levels = new Map<number, LoadedTile[]>();
    for (const tile of tiles) {
        if (tile.level < level - maxFinerLevels) continue;
        levels.set(tile.level, [...(levels.get(tile.level) ?? []), tile]);
    }
    return [...levels].sort(([a], [b]) => (a === level ? 1 : b === level ? -1 : b - a));
}

function join(tiles: LoadedTile[], {tileWidth, height}: SpectrogramSize) {
    const first = Math.min(...tiles.map(tile => tile.index));
    const last = tiles.find(tile => tile.index === Math.max(...tiles.map(({index}) => index)))!;

    const strip = document.createElement('canvas');
    strip.width = (last.index - first) * tileWidth + last.image.naturalWidth;
    strip.height = height;
    const context = strip.getContext('2d')!;
    for (const {index, image} of tiles) context.drawImage(image, (index - first) * tileWidth, 0);
    return {strip, start: first * tileWidth};
}
