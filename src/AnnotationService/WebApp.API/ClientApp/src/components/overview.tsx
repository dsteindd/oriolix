import {Add} from '@mui/icons-material';
import {Button, Paper, Typography} from '@mui/material';
import type {ReactNode} from 'react';
import {Link, useSearchParams} from 'react-router';
import {arrange, type Listing} from './listing';
import {ItemList} from './item-list';
import {ListTools} from './list-tools';
import {Page, type PathEntry} from './page';
import {QueryResult} from './query-result';

type OverviewProps<T> = {
    title: string;
    path?: PathEntry[];
    query: {data?: T[]; error?: unknown};
    listing: Listing<T>;
    addLabel: string;
    addPath: string;
    emptyText: string;
    renderItem: (item: T) => ReactNode;
};

/** A page that lists things of one kind and leads to a form that adds another one. */
export function Overview<T>({
    title, path, query, listing, addLabel, addPath, emptyText, renderItem
}: OverviewProps<T>) {
    const [params] = useSearchParams();
    const addButton = (
        <Button variant="contained" component={Link} to={addPath} startIcon={<Add/>}>{addLabel}</Button>
    );

    return (
        <Page title={title} path={path} actions={!!query.data?.length && addButton}>
            <QueryResult query={query}>
                {items => (items.length === 0
                    ? (
                        <Paper elevation={0} sx={{display: 'grid', justifyItems: 'center', gap: 2, px: 2, py: 6}}>
                            <Typography color="textSecondary" sx={{textAlign: 'center'}}>{emptyText}</Typography>
                            {addButton}
                        </Paper>
                    )
                    : (
                        <>
                            <ListTools sortings={listing.sortings}/>
                            <Results items={arrange(items, listing, params)} renderItem={renderItem}/>
                        </>
                    )
                )}
            </QueryResult>
        </Page>
    );
}

function Results<T>({items, renderItem}: Pick<OverviewProps<T>, 'renderItem'> & {items: T[]}) {
    if (items.length > 0) return <ItemList>{items.map(renderItem)}</ItemList>;
    return <Typography color="textSecondary" sx={{py: 4, textAlign: 'center'}}>Nothing matches your search.</Typography>;
}
