import {useState} from 'react';

/** A state that the browser remembers. */
export function useStoredState<T extends string>(key: string, initial: T, isValid: (value: string) => boolean) {
    const [state, setState] = useState<T>(() => {
        try {
            const stored = localStorage.getItem(key);
            return stored !== null && isValid(stored) ? stored as T : initial;
        } catch {
            return initial; // Not allowed to store anything.
        }
    });

    const setAndStore = (value: T) => {
        setState(value);
        try {
            localStorage.setItem(key, value);
        } catch {
            // It is only forgotten.
        }
    };

    return [state, setAndStore] as const;
}
