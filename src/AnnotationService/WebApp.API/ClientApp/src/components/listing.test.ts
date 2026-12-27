import {expect, it} from 'vitest';
import {arrange, byText, type Listing} from './listing';

const items = ['Garden 10', 'Forest', 'Garden 2'].map(name => ({name}));
const listing: Listing<{name: string}> = {
    textOf: ({name}) => name,
    sortings: {added: {label: 'First added'}, name: {label: 'Name', compare: byText(({name}) => name)}}
};
const names = (address: string) => arrange(items, listing, new URLSearchParams(address)).map(({name}) => name);

it('finds items that contain every word', () => {
    expect(names('q=gard+10')).toEqual(['Garden 10']);
    expect(names('q=+GARDEN+')).toEqual(['Garden 10', 'Garden 2']);
    expect(names('q=meadow')).toEqual([]);
});

it('sorts numbers by their value and leaves the original list alone', () => {
    expect(names('sort=name')).toEqual(['Forest', 'Garden 2', 'Garden 10']);
    expect(names('')).toEqual(['Garden 10', 'Forest', 'Garden 2']);
    expect(names('sort=toString')).toEqual(['Garden 10', 'Forest', 'Garden 2']);
});
