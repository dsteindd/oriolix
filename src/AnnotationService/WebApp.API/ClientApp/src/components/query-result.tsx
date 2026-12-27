import {Alert, Box, CircularProgress} from '@mui/material';
import type {ReactNode} from 'react';
import {errorMessage} from '../services/base-query';

type Query<T> = {
    data?: T;
    error?: unknown;
};

/** Renders loaded data, or how far loading it has come. */
export function QueryResult<T>({query, children}: {query: Query<T>; children: (data: T) => ReactNode}) {
    // Data that is only being refreshed stays visible, even if refreshing it fails.
    if (query.data !== undefined) return children(query.data);
    if (query.error) return <Alert severity="error">{errorMessage(query.error)}</Alert>;
    return <Loading/>;
}

export function Loading() {
    return (
        <Box sx={{display: 'grid', placeItems: 'center', py: 8}}>
            <CircularProgress aria-label="Loading"/>
        </Box>
    );
}
