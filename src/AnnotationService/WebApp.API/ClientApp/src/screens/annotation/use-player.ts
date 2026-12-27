import {type RefObject, useEffect, useLayoutEffect, useRef, useState} from 'react';

type PlayerOptions = {
    audioRef: RefObject<HTMLAudioElement | null>;
    /** An element that is moved from the left to the right of its container while the section is played. */
    barRef: RefObject<HTMLElement | null>;
    /** The section to play, in seconds. */
    from: number;
    to: number;
};

/** Plays the visible section. It moves the bar by itself, so that playing audio does not render anything. */
export function usePlayer({audioRef, barRef, from, to}: PlayerOptions) {
    // The audio element only follows when it starts to play. Seeking makes it load a part of the file.
    const position = useRef(from);
    const [isPlaying, setIsPlaying] = useState(false);

    const seek = (time: number) => {
        position.current = Math.min(Math.max(time, from), to);
        if (isPlaying) audioRef.current!.currentTime = position.current;
        placeBar(barRef.current, position.current, from, to);
    };

    const toggle = () => {
        const player = audioRef.current!;
        if (!player.paused) {
            player.pause();
            return;
        }
        player.currentTime = position.current;
        // Moving the section right after the start interrupts it, which is not an error.
        player.play().catch(() => setIsPlaying(false));
    };

    const step = (direction: 1 | -1) => seek(position.current + direction * 0.005 * (to - from));

    useLayoutEffect(() => {
        audioRef.current!.pause();
        position.current = from;
    }, [audioRef, from]);

    useLayoutEffect(() => {
        placeBar(barRef.current, position.current, from, to);
    }, [barRef, from, to]);

    useEffect(() => {
        const player = audioRef.current!;
        const update = () => setIsPlaying(!player.paused);
        player.addEventListener('play', update);
        player.addEventListener('pause', update);
        return () => {
            player.removeEventListener('play', update);
            player.removeEventListener('pause', update);
        };
    }, [audioRef]);

    useEffect(() => {
        if (!isPlaying) return undefined;

        const follow = () => {
            const player = audioRef.current!;
            if (player.currentTime >= to || player.ended) {
                player.pause();
                position.current = from;
            } else {
                position.current = player.currentTime;
            }
            placeBar(barRef.current, position.current, from, to);
        };

        let frame = requestAnimationFrame(function next() {
            follow();
            frame = requestAnimationFrame(next);
        });
        // Browsers do not draw frames for tabs in the background, but the section still has to end.
        const timer = setInterval(follow, 250);
        return () => {
            cancelAnimationFrame(frame);
            clearInterval(timer);
        };
    }, [audioRef, barRef, from, isPlaying, to]);

    return {isPlaying, toggle, seek, step};
}

function placeBar(bar: HTMLElement | null, time: number, from: number, to: number) {
    if (bar) bar.style.left = `${(time - from) / (to - from) * 100}%`;
}
