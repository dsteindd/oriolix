export type ImageSettings = {
    isInverted: boolean;
    isThresholded: boolean;
    /** Darkest and brightest gray that become white, everything else becomes black. */
    threshold: [number, number];
};

export const defaultImageSettings: ImageSettings = {isInverted: false, isThresholded: false, threshold: [0, 255]};

const filterId = 'spectrogram-threshold';

/** The browser applies filters while it paints, so changing them needs neither the pixels nor a new image. */
export function cssFilter({isInverted, isThresholded}: ImageSettings): string | undefined {
    const filters = [isThresholded && `url(#${filterId})`, isInverted && 'invert(1)'].filter(Boolean);
    return filters.join(' ') || undefined;
}

export function ThresholdFilter({threshold: [min, max]}: Pick<ImageSettings, 'threshold'>) {
    // One entry for each of the 256 gray values.
    const table = Array.from({length: 256}, (_, gray) => (gray >= min && gray <= max ? 1 : 0)).join(' ');

    return (
        <svg width="0" height="0" style={{position: 'absolute'}} aria-hidden>
            <filter id={filterId} colorInterpolationFilters="sRGB">
                <feComponentTransfer>
                    <feFuncR type="discrete" tableValues={table}/>
                    <feFuncG type="discrete" tableValues={table}/>
                    <feFuncB type="discrete" tableValues={table}/>
                </feComponentTransfer>
            </filter>
        </svg>
    );
}
