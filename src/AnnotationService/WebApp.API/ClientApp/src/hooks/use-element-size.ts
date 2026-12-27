import {useCallback, useState} from 'react';

/** Measures the element that receives the returned ref, also when only its container changes its size. */
export function useElementSize() {
    const [size, setSize] = useState({width: 0, height: 0});

    const ref = useCallback((element: Element | null) => {
        if (!element) return undefined;

        const observer = new ResizeObserver(([{contentRect: {width, height}}]) => setSize({width, height}));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, size] as const;
}
