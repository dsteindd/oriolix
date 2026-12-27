import {
    Box, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Toolbar,
    Typography
} from '@mui/material';
import {type ReactNode, useState} from 'react';
import {AiFillCaretLeft, AiFillCaretRight, AiFillEye, AiOutlineEye} from 'react-icons/ai';

export type Column<T> = {
    header: string;
    render: (item: T) => ReactNode;
};

type SelectableTableProps<T> = {
    title: string;
    items: T[];
    columns: Column<T>[];
    selectedId?: string;
    onSelect: (item: T) => void;
    /** Whether the spectrogram moves along with the selection. */
    follow: boolean;
    onFollowChange: (follow: boolean) => void;
    toolbar?: ReactNode;
};

/** A table with pages in which one row can be selected, by clicking or by stepping through. */
export function SelectableTable<T extends {id: string}>({
    title, items, columns, selectedId, onSelect, follow, onFollowChange, toolbar
}: SelectableTableProps<T>) {
    const [requestedPage, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(5);

    // Deleting items can remove the last page.
    const page = Math.min(requestedPage, Math.max(0, Math.ceil(items.length / rowsPerPage) - 1));
    const firstRow = page * rowsPerPage;
    const selectedIndex = items.findIndex(item => item.id === selectedId);

    const step = (direction: 1 | -1) => {
        const index = selectedIndex < 0 ? firstRow : selectedIndex + direction;
        const item = items[index];
        if (!item) return;
        setPage(Math.floor(index / rowsPerPage));
        onSelect(item);
    };

    return (
        <Paper sx={{minWidth: 500, maxWidth: '100%', mb: 2}}>
            <Toolbar>
                <Typography sx={{flex: '1 1 100%'}}>{title}</Typography>
                {toolbar}
                <Box sx={{display: 'flex'}}>
                    <IconButton aria-label="Previous" onClick={() => step(-1)}><AiFillCaretLeft/></IconButton>
                    <IconButton
                        aria-label="Move the spectrogram to the selection"
                        aria-pressed={follow}
                        onClick={() => onFollowChange(!follow)}
                    >
                        {follow ? <AiFillEye/> : <AiOutlineEye/>}
                    </IconButton>
                    <IconButton aria-label="Next" onClick={() => step(1)}><AiFillCaretRight/></IconButton>
                </Box>
            </Toolbar>
            <TableContainer>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            {columns.map(({header}) => <TableCell key={header} align="right">{header}</TableCell>)}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {items.slice(firstRow, firstRow + rowsPerPage).map(item => (
                            <TableRow
                                key={item.id}
                                selected={item.id === selectedId}
                                sx={{cursor: 'pointer'}}
                                onClick={() => onSelect(item)}
                            >
                                {columns.map(({header, render}) => (
                                    <TableCell key={header} align="right">{render(item)}</TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
            <TablePagination
                component="div"
                rowsPerPageOptions={[5, 10]}
                count={items.length}
                page={page}
                rowsPerPage={rowsPerPage}
                onPageChange={(_, newPage) => setPage(newPage)}
                onRowsPerPageChange={event => {
                    setRowsPerPage(Number(event.target.value));
                    setPage(0);
                }}
            />
        </Paper>
    );
}
