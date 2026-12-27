import {Box, ButtonBase} from '@mui/material';
import {type ReactNode, useEffect} from 'react';
import {List, type RowComponentProps, useListRef} from 'react-window';

type SelectableListProps<T> = {
    label: string;
    items: T[];
    rowHeight: number;
    renderItem: (item: T) => ReactNode;
    selectedId?: string;
    onSelect: (item: T) => void;
};

type Item = {id: string};
type RowProps<T> = Omit<SelectableListProps<T>, 'label' | 'rowHeight'>;

/** Fills its container and renders only the visible rows. The selected one is scrolled into view. */
export function SelectableList<T extends Item>({label, rowHeight, ...rowProps}: SelectableListProps<T>) {
    const {items, selectedId} = rowProps;
    const list = useListRef(null);
    const selectedIndex = items.findIndex(({id}) => id === selectedId);

    useEffect(() => {
        if (selectedIndex >= 0) list.current?.scrollToRow({index: selectedIndex, align: 'smart'});
    }, [list, selectedIndex]);

    return (
        <List
            aria-label={label}
            listRef={list}
            style={{height: '100%'}}
            defaultHeight={400}
            rowComponent={Row<T>}
            rowCount={items.length}
            rowHeight={rowHeight}
            rowProps={rowProps}
        />
    );
}

function Row<T extends Item>({
    index, style, ariaAttributes, items, renderItem, selectedId, onSelect
}: RowComponentProps<RowProps<T>>) {
    const item = items[index];
    const isSelected = item.id === selectedId;

    return (
        <Box style={style} {...ariaAttributes} sx={{py: '1px'}}>
            <ButtonBase
                aria-pressed={isSelected}
                onClick={() => onSelect(item)}
                sx={{
                    width: '100%', height: '100%', px: 1.25, gap: 1.25, borderRadius: 1, fontSize: 13,
                    justifyContent: 'flex-start', textAlign: 'left',
                    bgcolor: isSelected ? 'action.selected' : undefined,
                    '&:hover': {bgcolor: 'action.hover'},
                    '&:focus-visible': {outline: 2, outlineColor: 'primary.main', outlineOffset: -2}
                }}
            >
                {renderItem(item)}
            </ButtonBase>
        </Box>
    );
}
