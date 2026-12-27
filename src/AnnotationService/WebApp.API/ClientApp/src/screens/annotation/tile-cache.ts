import {spectrogramTileUrl} from '../../services/urls';
import type {Tile} from './tiles';

// About 50 MB of pixels.
const maxTiles = 100;

export type LoadedTile = Tile & {image: HTMLImageElement};

/** Loads the tiles of one spectrogram and keeps the ones that were needed last. */
export class TileCache {
    private readonly loaded = new Map<string, LoadedTile>();
    private readonly loading = new Map<string, HTMLImageElement>();

    constructor(
        private readonly fileId: string,
        private readonly onChange: (hasFailed: boolean) => void
    ) {}

    get tiles(): Iterable<LoadedTile> {
        return this.loaded.values();
    }

    /** Loads these tiles, the first ones first, and stops loading any others. */
    request(tiles: Tile[]) {
        const wanted = new Set(tiles.map(keyOf));
        for (const [key, image] of this.loading) {
            if (wanted.has(key)) continue;
            this.loading.delete(key);
            image.src = '';
        }

        for (const tile of tiles) {
            const key = keyOf(tile);
            const loaded = this.loaded.get(key);
            if (loaded) {
                // Moves it to the end, away from the tiles that are dropped first.
                this.loaded.delete(key);
                this.loaded.set(key, loaded);
            } else if (!this.loading.has(key)) {
                void this.load(tile, key);
            }
        }
    }

    private async load(tile: Tile, key: string) {
        const image = new Image();
        this.loading.set(key, image);
        image.src = spectrogramTileUrl(this.fileId, tile);
        const isLoaded = await image.decode().then(() => true, () => false);

        // Not wanted anymore.
        if (this.loading.get(key) !== image) return;
        this.loading.delete(key);

        if (isLoaded) {
            this.loaded.set(key, {...tile, image});
            for (const oldest of this.loaded.keys()) {
                if (this.loaded.size <= maxTiles) break;
                this.loaded.delete(oldest);
            }
        }
        this.onChange(!isLoaded);
    }
}

const keyOf = ({level, index}: Tile) => `${level}/${index}`;
