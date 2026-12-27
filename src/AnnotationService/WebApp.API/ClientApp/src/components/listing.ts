/** How a list can be searched and sorted. */
export type Listing<T> = {
    /** What the search looks at. */
    textOf: (item: T) => string;
    /** The first one is used until another one is chosen. Without a comparison the order stays as it is. */
    sortings: Record<string, {label: string; compare?: (a: T, b: T) => number}>;
};

/** Names of the parameters in the address, so that a search survives reloading and going back. */
export const searchParam = 'q';
export const sortParam = 'sort';

export function arrange<T>(items: T[], {textOf, sortings}: Listing<T>, params: URLSearchParams): T[] {
    const words = (params.get(searchParam) ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const matching = items.filter(item => {
        const text = textOf(item).toLowerCase();
        return words.every(word => text.includes(word));
    });
    const compare = sortings[sortingOf(sortings, params)].compare;
    return compare ? matching.sort(compare) : matching;
}

export function sortingOf(sortings: Listing<never>['sortings'], params: URLSearchParams): string {
    const requested = params.get(sortParam);
    return requested !== null && Object.hasOwn(sortings, requested) ? requested : Object.keys(sortings)[0];
}

/** Sorts "Garden 2" before "Garden 10". */
export const byText = <T>(textOf: (item: T) => string) => (a: T, b: T) =>
    textOf(a).localeCompare(textOf(b), undefined, {numeric: true, sensitivity: 'base'});
