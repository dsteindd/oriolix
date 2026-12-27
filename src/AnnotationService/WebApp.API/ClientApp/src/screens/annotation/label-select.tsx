import {Autocomplete, Box, TextField} from '@mui/material';
import {matchSorter} from 'match-sorter';
import type {Ref} from 'react';
import type {Label} from '../../models/label-set';

type LabelSelectProps = {
    title: string;
    labels: Label[];
    value?: Label;
    onChange: (label?: Label) => void;
    colorOf?: (name: string) => string;
    inputRef?: Ref<HTMLInputElement>;
    isRequired?: boolean;
    isMissing?: boolean;
};

export function LabelSelect({
    title, labels, value, onChange, colorOf, inputRef, isRequired = false, isMissing = false
}: LabelSelectProps) {
    return (
        <Autocomplete
            size="small"
            fullWidth
            blurOnSelect
            openOnFocus
            disableClearable={isRequired}
            options={labels}
            value={value ?? null}
            onChange={(_, label) => onChange(label ?? undefined)}
            // Annotations only know the names of their labels.
            isOptionEqualToValue={(a, b) => a.name === b.name}
            getOptionLabel={label => label.name}
            getOptionKey={label => label.id}
            filterOptions={(options, {inputValue}) => matchSorter(options, inputValue, {keys: ['name', 'altName']})}
            renderInput={params => (
                <TextField {...params} label={title} inputRef={inputRef} error={isMissing} focused={isMissing || undefined}/>
            )}
            renderOption={({key, ...props}, label) => (
                <Box key={key} component="li" {...props} sx={{gap: 1}}>
                    {colorOf && <LabelDot color={colorOf(label.name)}/>}
                    <span>
                        {label.name}
                        <Box component="small" sx={{display: 'block', color: 'text.secondary'}}>{label.altName}</Box>
                    </span>
                </Box>
            )}
        />
    );
}

export function LabelDot({color}: {color: string}) {
    return (
        <Box
            component="span"
            sx={{
                flex: 'none', width: 10, height: 10, borderRadius: '50%', bgcolor: color,
                // The colors are made for the spectrogram. On white, some need an edge.
                boxShadow: '0 0 0 1px rgba(12, 17, 27, 0.45)'
            }}
        />
    );
}
