export type ColorMapName = keyof typeof colorMaps;

/** From quiet to loud. All of them get steadily brighter or darker, so they do not invent edges that are not there. */
export const colorMaps = {
    oriole: {
        label: 'Oriole',
        colors: ['#070b16', '#0f2140', '#1d3f6e', '#4a5f84', '#8d7f6e', '#c99a3d', '#f5b82e', '#ffdf8a', '#fffbe8']
    },
    magma: {
        label: 'Magma',
        colors: [
            '#000004', '#180f3d', '#440f76', '#721f81', '#9e2f7f', '#cd4071', '#f1605d', '#fd9668', '#feca8d', '#fcfdbf'
        ]
    },
    viridis: {
        label: 'Viridis',
        colors: [
            '#440154', '#482878', '#3e4989', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725'
        ]
    },
    night: {label: 'Black and white', colors: ['#000000', '#ffffff']},
    paper: {label: 'White and black', colors: ['#ffffff', '#000000']}
};

/** The gray values that get the first and the last color. */
export type Levels = [number, number];

const filterId = 'spectrogram-colors';
export const colorFilter = `url(#${filterId})`;

/** What each of the 256 gray values becomes, as numbers from 0 to 1 for red, green and blue. */
export function colorTable(name: ColorMapName, [black, white]: Levels): [number, number, number][] {
    const stops = colorMaps[name].colors.map(color =>
        [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16) / 255));

    return Array.from({length: 256}, (_, gray) => {
        const share = Math.min(Math.max((gray - black) / Math.max(1, white - black), 0), 1);
        const position = share * (stops.length - 1);
        const index = Math.min(Math.floor(position), stops.length - 2);
        const [from, to] = [stops[index], stops[index + 1]];
        return from.map((value, channel) =>
            value + (to[channel] - value) * (position - index)) as [number, number, number];
    });
}

/** The browser colors the picture while it paints it, so other colors need neither the pixels nor a new picture. */
export function ColorFilter({name, levels}: {name: ColorMapName; levels: Levels}) {
    const table = colorTable(name, levels);
    const values = (channel: number) => table.map(color => color[channel].toFixed(4)).join(' ');

    return (
        <svg width="0" height="0" style={{position: 'absolute'}} aria-hidden>
            <filter id={filterId} colorInterpolationFilters="sRGB">
                <feComponentTransfer>
                    <feFuncR type="table" tableValues={values(0)}/>
                    <feFuncG type="table" tableValues={values(1)}/>
                    <feFuncB type="table" tableValues={values(2)}/>
                </feComponentTransfer>
            </filter>
        </svg>
    );
}

export function gradientOf(name: ColorMapName): string {
    return `linear-gradient(to right, ${colorMaps[name].colors.join(', ')})`;
}
