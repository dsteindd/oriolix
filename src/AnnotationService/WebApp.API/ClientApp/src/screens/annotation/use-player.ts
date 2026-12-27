import {type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState} from 'react';
import type {Range} from './viewport';

type PlayerOptions = {
    audioRef: RefObject<HTMLAudioElement | null>;
    /** An element that is moved to the playback position within its container. */
    barRef: RefObject<HTMLElement | null>;
    /** The visible section, in seconds. */
    from: number;
    to: number;
    /** Called when the position reaches the end of the visible section. */
    onTurnPage: (time: number) => void;
};

/** Plays the recording. It moves the bar by itself, so that only a new section renders anything. */
export function usePlayer({audioRef, barRef, from, to, onTurnPage}: PlayerOptions) {
    // The audio element only follows when it starts to play. Seeking makes it load a part of the file.
    const position = useRef(from);
    /** Where to stop and go back to the start, if only a part of the recording is played. */
    const part = useRef<Range>(undefined);
    const [isPlaying, setIsPlaying] = useState(false);

    const moveTo = (time: number) => {
        position.current = time;
        placeBar(barRef.current, time, from, to);
    };

    /** Playing starts with something that can be seen. */
    const startWhereVisible = () => {
        if (position.current < from || position.current >= to) moveTo(from);
    };

    const start = () => {
        const player = audioRef.current!;
        player.currentTime = position.current;
        // Another click right after the start interrupts it, which is not an error.
        player.play().catch(() => setIsPlaying(false));
    };

    const toggle = () => {
        const player = audioRef.current!;
        if (!player.paused) {
            player.pause();
            return;
        }
        part.current = undefined;
        startWhereVisible();
        start();
    };

    const playPart = (range: Range) => {
        part.current = range;
        moveTo(range.min);
        start();
    };

    const seek = (time: number) => {
        part.current = undefined;
        moveTo(Math.min(Math.max(time, from), to));
        if (isPlaying) audioRef.current!.currentTime = position.current;
    };

    const step = (direction: 1 | -1) => seek(position.current + direction * 0.005 * (to - from));

    useLayoutEffect(() => {
        placeBar(barRef.current, position.current, from, to);
    }, [barRef, from, to]);

    const follow = useEffectEvent(() => {
        const player = audioRef.current!;
        if (part.current && (player.currentTime >= part.current.max || player.ended)) {
            player.pause();
            moveTo(part.current.min);
            return;
        }
        const last = position.current;
        moveTo(player.currentTime);
        // Whoever looks at another section in the meantime is not taken back.
        if (last <= to && player.currentTime > to) onTurnPage(player.currentTime);
    });

    useEffect(() => {
        const player = audioRef.current!;
        const update = () => setIsPlaying(!player.paused);
        const events = ['play', 'pause', 'ended'];
        events.forEach(event => player.addEventListener(event, update));
        return () => events.forEach(event => player.removeEventListener(event, update));
    }, [audioRef]);

    useEffect(() => {
        if (!isPlaying) return undefined;

        let frame = requestAnimationFrame(function next() {
            follow();
            frame = requestAnimationFrame(next);
        });
        // Browsers do not draw frames for tabs in the background, but a part still has to end.
        const timer = setInterval(() => follow(), 250);
        return () => {
            cancelAnimationFrame(frame);
            clearInterval(timer);
        };
    }, [isPlaying]);

    return {isPlaying, toggle, playPart, seek, step};
}

function placeBar(bar: HTMLElement | null, time: number, from: number, to: number) {
    if (bar) bar.style.left = `${(time - from) / (to - from) * 100}%`;
}
