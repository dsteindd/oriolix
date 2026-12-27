import {useEffect, useEffectEvent} from 'react';

/** Maps keys such as "r", "Escape" or "ctrl+z" to what they do. */
export type Hotkeys = Record<string, (() => void) | undefined>;

/** Handles keys on the whole page, except where they already mean something: in text fields, menus and dialogs. */
export function useHotkeys(hotkeys: Hotkeys) {
    const handle = useEffectEvent((event: KeyboardEvent) => {
        if (event.altKey || hasOwnKeys(event.target, event.key)) return;

        const isControl = event.ctrlKey || event.metaKey;
        const action = hotkeys[isControl ? `ctrl+${event.key}` : event.key];
        if (!action) return;

        // Without this the page scrolls, and the button that was used last is pressed again.
        event.preventDefault();
        if (event.type === 'keydown') action();
    });

    useEffect(() => {
        const listener = (event: KeyboardEvent) => handle(event);
        document.addEventListener('keydown', listener);
        document.addEventListener('keyup', listener);
        return () => {
            document.removeEventListener('keydown', listener);
            document.removeEventListener('keyup', listener);
        };
    }, []);
}

function hasOwnKeys(target: EventTarget | null, key: string): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.closest('[role=dialog], [role=menu], [role=listbox], [role=combobox], textarea, select')) return true;
    if (!(target instanceof HTMLInputElement) || target.type === 'checkbox') return false;

    // Ratings and sliders only need the arrows.
    return !['radio', 'range'].includes(target.type) || key.startsWith('Arrow');
}
