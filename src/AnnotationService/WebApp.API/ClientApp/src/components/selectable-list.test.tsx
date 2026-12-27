import {cleanup, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, expect, it, vi} from 'vitest';
import {SelectableList} from './selectable-list';

const items = Array.from({length: 1000}, (_, index) => ({id: String(index), name: `Item ${index}`}));

afterEach(cleanup);

it('renders only some of many items and selects one', async () => {
    const onSelect = vi.fn();
    render(
        <SelectableList
            label="Items"
            items={items}
            rowHeight={40}
            renderItem={item => item.name}
            selectedId="1"
            onSelect={onSelect}
        />
    );
    expect(screen.getAllByRole('button').length).toBeLessThan(50);
    expect(screen.getByRole('button', {name: 'Item 1'}).getAttribute('aria-pressed')).toBe('true');

    await userEvent.click(screen.getByRole('button', {name: 'Item 2'}));
    expect(onSelect).toHaveBeenCalledWith(items[2]);
});
