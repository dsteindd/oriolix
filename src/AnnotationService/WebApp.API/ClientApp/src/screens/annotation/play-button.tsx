import {Pause, PlayArrow} from '@mui/icons-material';
import {IconButton} from '@mui/material';
import {type RefObject, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useHotkeys} from '../../hooks/use-hotkeys';

type PlayButtonProps = {
    src: string;
    /** The section to play, in seconds. */
    from: number;
    to: number;
    /** An element that is moved from the left to the right of its container while the section is played. */
    barRef: RefObject<HTMLElement | null>;
};

export function PlayButton({src, from, to, barRef}: PlayButtonProps) {
    const audio = useRef<HTMLAudioElement>(null);
    // The audio element only follows when it starts to play. Seeking makes it load a part of the file.
    const position = useRef(from);
    const [isPlaying, setIsPlaying] = useState(false);

    const moveTo = (time: number) => {
        position.current = time;
        placeBar(barRef.current, time, from, to);
    };

    const toggle = () => {
        const player = audio.current!;
        if (!player.paused) {
            player.pause();
            return;
        }
        player.currentTime = position.current;
        // Moving the section right after the start interrupts it, which is not an error.
        player.play().catch(() => setIsPlaying(false));
    };

    const step = (direction: 1 | -1) => {
        if (isPlaying) return;
        moveTo(Math.min(Math.max(position.current + direction * 0.005 * (to - from), from), to));
    };

    useHotkeys({
        ' ': toggle,
        ArrowLeft: () => step(-1),
        ArrowRight: () => step(1)
    });

    useLayoutEffect(() => {
        audio.current!.pause();
        position.current = from;
    }, [from]);

    useLayoutEffect(() => {
        placeBar(barRef.current, position.current, from, to);
    }, [barRef, from, to]);

    useEffect(() => {
        if (!isPlaying) return undefined;

        const follow = () => {
            const player = audio.current!;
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
    }, [barRef, from, isPlaying, to]);

    return (
        <>
            <audio
                ref={audio}
                src={src}
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />
            <IconButton aria-label={isPlaying ? 'Pause' : 'Play'} onClick={toggle}>
                {isPlaying ? <Pause/> : <PlayArrow/>}
            </IconButton>
        </>
    );
}

function placeBar(bar: HTMLElement | null, time: number, from: number, to: number) {
    if (bar) bar.style.left = `${(time - from) / (to - from) * 100}%`;
}
