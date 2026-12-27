import {Search} from '@mui/icons-material';
import {Box, InputAdornment, MenuItem, TextField} from '@mui/material';
import {useSearchParams} from 'react-router';
import {type Listing, searchParam, sortingOf, sortParam} from './listing';

/** Changes the address, from which the list takes its order. */
export function ListTools({sortings}: {sortings: Listing<never>['sortings']}) {
    const [params, setParams] = useSearchParams();
    const names = Object.keys(sortings);

    const change = (name: string, value: string, isDefault: boolean) => setParams(current => {
        const changed = new URLSearchParams(current);
        if (isDefault) changed.delete(name);
        else changed.set(name, value);
        return changed;
    }, {replace: true});

    return (
        <Box sx={{display: 'flex', gap: 1.5, mb: 1.5}}>
            <TextField
                type="search"
                placeholder="Search"
                value={params.get(searchParam) ?? ''}
                onChange={({target: {value}}) => change(searchParam, value, value === '')}
                slotProps={{
                    htmlInput: {'aria-label': 'Search'},
                    input: {startAdornment: <InputAdornment position="start"><Search fontSize="small"/></InputAdornment>}
                }}
            />
            {names.length > 1 && (
                <TextField
                    select
                    label="Sort by"
                    value={sortingOf(sortings, params)}
                    onChange={({target: {value}}) => change(sortParam, value, value === names[0])}
                    sx={{flex: 'none', width: {xs: 150, sm: 200}}}
                >
                    {names.map(name => <MenuItem key={name} value={name}>{sortings[name].label}</MenuItem>)}
                </TextField>
            )}
        </Box>
    );
}
