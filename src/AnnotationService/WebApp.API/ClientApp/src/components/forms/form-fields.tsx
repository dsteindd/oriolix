import {Box, FormControlLabel, FormHelperText, MenuItem, Switch, TextField as MuiTextField} from '@mui/material';
import {useField} from 'formik';
import type {PropsWithChildren} from 'react';
import {FileDrop} from '../file-drop';

type FieldProps = {
    /** The name of the value within the form. */
    name: string;
    label: string;
};

/** Fields next to each other, or below each other on small screens. */
export function FieldRow({children}: PropsWithChildren) {
    return (
        <Box sx={{display: 'grid', gap: 2.5, gridTemplateColumns: {sm: 'repeat(auto-fit, minmax(0, 1fr))'}}}>
            {children}
        </Box>
    );
}

/** Only complains after the field has been left, so that nobody is corrected while typing. */
function useValidatedField<T>(name: string) {
    const [input, {error, touched}, {setValue}] = useField<T>(name);
    const message = touched ? error : undefined;
    return {input, message, setValue};
}

type TextFieldProps = FieldProps & {
    type?: 'text' | 'email' | 'number' | 'datetime-local';
    placeholder?: string;
    /** More than one makes it a text area. */
    rows?: number;
};

export function TextField({name, label, type = 'text', placeholder, rows}: TextFieldProps) {
    const {input, message} = useValidatedField<string | number>(name);

    return (
        <MuiTextField
            {...input}
            id={name}
            label={label}
            type={type}
            placeholder={placeholder}
            multiline={rows !== undefined}
            rows={rows}
            error={message !== undefined}
            helperText={message}
            slotProps={{
                htmlInput: type === 'number' ? {step: 'any'} : undefined,
                // Browsers always show something in there.
                inputLabel: type === 'datetime-local' ? {shrink: true} : undefined
            }}
        />
    );
}

type SelectFieldProps = FieldProps & {
    options: {id: string; name: string}[];
    /** The text for making no choice, which is an empty string. */
    emptyLabel?: string;
};

export function SelectField({name, label, options, emptyLabel}: SelectFieldProps) {
    const {input, message} = useValidatedField<string>(name);

    return (
        <MuiTextField
            {...input}
            select
            id={name}
            label={label}
            // A choice cannot be shown before the options have been loaded.
            value={options.some(({id}) => id === input.value) ? input.value : ''}
            error={message !== undefined}
            helperText={message}
        >
            {emptyLabel && <MenuItem value=""><em>{emptyLabel}</em></MenuItem>}
            {options.map(({id, name}) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
        </MuiTextField>
    );
}

export function FileField({name, label, accept}: FieldProps & {accept?: string}) {
    const {input, message, setValue} = useValidatedField<File | undefined>(name);

    return (
        <div>
            <FileDrop
                label={label}
                accept={accept}
                hint={input.value?.name ?? accept}
                hasError={message !== undefined}
                onFiles={([file]) => void setValue(file)}
                onBlur={() => input.onBlur({target: {name}})}
            />
            {message && <FormHelperText error>{message}</FormHelperText>}
        </div>
    );
}

export function SwitchField({name, label}: FieldProps) {
    const [input] = useField({name, type: 'checkbox'});
    return <FormControlLabel control={<Switch {...input}/>} label={label}/>;
}
