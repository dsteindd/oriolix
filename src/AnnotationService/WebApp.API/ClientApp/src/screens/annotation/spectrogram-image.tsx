import {memo, useEffect, useRef, useState} from 'react';
import {spectrogramUrl} from '../../services/urls';
import {toPosition, type Viewport} from './viewport';

const minRequestInterval = 150;

type SpectrogramImageProps = {
    fileId: string;
    viewport: Viewport;
    /** Width on the screen in CSS pixels. */
    width: number;
    filter?: string;
};

/** Until the image of a new section has arrived, the previous one is moved and stretched to where it belongs. */
export const SpectrogramImage = memo(function SpectrogramImage({
    fileId, viewport, width, filter
}: SpectrogramImageProps) {
    const {image, hasFailed} = useSpectrogramImage(fileId, viewport, width);

    return (
        <div style={{position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#000', filter}}>
            {image && <img src={image.url} alt="" draggable={false} style={placement(image.viewport, viewport)}/>}
            {hasFailed && <p style={{color: '#fff', padding: 8}}>The spectrogram could not be loaded.</p>}
        </div>
    );
});

function placement(image: Viewport, viewport: Viewport): React.CSSProperties {
    const topLeft = toPosition({time: image.minT, frequency: image.maxF}, viewport);
    const bottomRight = toPosition({time: image.maxT, frequency: image.minF}, viewport);
    const percent = (value: number) => `${value * 100}%`;

    return {
        position: 'absolute',
        maxWidth: 'none',
        left: percent(topLeft.x),
        top: percent(topLeft.y),
        width: percent(bottomRight.x - topLeft.x),
        height: percent(bottomRight.y - topLeft.y)
    };
}

function useSpectrogramImage(fileId: string, viewport: Viewport, width: number) {
    const [image, setImage] = useState<{url: string; viewport: Viewport}>();
    const [hasFailed, setHasFailed] = useState(false);
    const requests = useRef({lastStart: 0, started: 0, finished: 0});

    useEffect(() => {
        if (width === 0) return undefined;

        const load = async () => {
            const state = requests.current;
            const number = ++state.started;
            state.lastStart = Date.now();

            const url = spectrogramUrl(fileId, viewport, Math.ceil(width * window.devicePixelRatio));
            const element = new Image();
            element.src = url;
            const isLoaded = await element.decode().then(() => true, () => false);

            // Answers can arrive in a different order than they were requested.
            if (number < state.finished) return;
            state.finished = number;
            setHasFailed(!isLoaded);
            if (isLoaded) setImage({url, viewport});
        };

        // While the section keeps changing, this still loads an image from time to time.
        const wait = requests.current.lastStart + minRequestInterval - Date.now();
        const timer = setTimeout(() => void load(), Math.max(0, wait));
        return () => clearTimeout(timer);
    }, [fileId, viewport, width]);

    return {image, hasFailed};
}
