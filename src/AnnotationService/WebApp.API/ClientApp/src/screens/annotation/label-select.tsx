import {Autocomplete, ListItem, ListItemText, TextField} from '@mui/material';
import {matchSorter} from 'match-sorter';
import type {Label} from '../../models/label-set';

type LabelSelectProps = {
    title: string;
    labels: Label[];
    value?: Label;
    onChange: (label?: Label) => void;
};

export function LabelSelect({title, labels, value, onChange}: LabelSelectProps) {
    return (
        <Autocomplete
            blurOnSelect
            sx={{width: 300}}
            options={labels}
            value={value ?? null}
            onChange={(_, label) => onChange(label ?? undefined)}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            getOptionLabel={label => label.name}
            getOptionKey={label => label.id}
            filterOptions={(options, {inputValue}) => matchSorter(options, inputValue, {keys: ['name', 'altName']})}
            renderInput={params => <TextField {...params} label={title}/>}
            renderOption={({key, ...props}, label) => (
                <ListItem key={key} {...props}>
                    <ListItemText primary={label.name} secondary={label.altName}/>
                </ListItem>
            )}
        />
    );
}
