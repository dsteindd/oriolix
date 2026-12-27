import {cleanup, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {useState} from 'react';
import {afterEach, expect, it, vi} from 'vitest';
import {SelectableTable} from './selectable-table';

const items = Array.from({length: 7}, (_, index) => ({id: String(index), name: `Item ${index}`}));

function Example({rows = items, onSelect}: {rows?: typeof items; onSelect: (id: string) => void}) {
    const [selectedId, setSelectedId] = useState<string>();
    return (
        <SelectableTable
            title="Items"
            items={rows}
            columns={[{header: 'Name', render: item => item.name}]}
            selectedId={selectedId}
            onSelect={({id}) => {
                setSelectedId(id);
                onSelect(id);
            }}
            follow={false}
            onFollowChange={() => {}}
        />
    );
}

afterEach(cleanup);

it('steps through the items and turns the page', async () => {
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect}/>);
    expect(screen.queryByText('Item 5')).toBeNull();

    const next = screen.getByRole('button', {name: 'Next'});
    for (let i = 0; i < 6; i++) await userEvent.click(next);

    expect(onSelect.mock.calls.flat()).toEqual(['0', '1', '2', '3', '4', '5']);
    expect(screen.getByText('Item 5')).toBeTruthy();
    expect(screen.queryByText('Item 0')).toBeNull();
});

it('stays on an existing page when items disappear', async () => {
    const {rerender} = render(<Example onSelect={() => {}}/>);
    await userEvent.click(screen.getByRole('button', {name: /next page/i}));
    expect(screen.getByText('Item 6')).toBeTruthy();

    rerender(<Example rows={items.slice(0, 3)} onSelect={() => {}}/>);
    expect(screen.getByText('Item 0')).toBeTruthy();
});
