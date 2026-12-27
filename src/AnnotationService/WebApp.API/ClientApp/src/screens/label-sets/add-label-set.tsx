import {
    Box, Button, IconButton, ListItem, ListItemText, TextField as MuiTextField, ToggleButton, ToggleButtonGroup,
    Typography
} from '@mui/material';
import {useField} from 'formik';
import {useState} from 'react';
import {MdAdd, MdCancel} from 'react-icons/md';
import {useNavigate} from 'react-router';
import {List, type RowComponentProps} from 'react-window';
import {array, object, string} from 'yup';
import {FileDrop} from '../../components/file-drop';
import {EntityForm} from '../../components/forms/entity-form';
import {SwitchField, TextField} from '../../components/forms/form-fields';
import {descriptiveName} from '../../components/forms/validation';
import {Page} from '../../components/page';
import type {LabelNames, LabelSetInput} from '../../models/label-set';
import {useAddLabelSetMutation} from '../../services/api';
import {parseLabels} from './parse-labels';

const schema = object({
    name: descriptiveName('label set'),
    description: string()
        .required('Please describe your label set')
        .min(5, 'Please describe your label set with at least 5 characters')
        .max(120, 'Please describe your label set with at most 120 characters'),
    labels: array().min(1, 'Add at least one label')
});

const rowHeight = 60;

const initialValues: LabelSetInput = {name: '', description: '', isPublic: false, labels: []};

export function AddLabelSet() {
    const [addLabelSet] = useAddLabelSetMutation();
    const navigate = useNavigate();

    return (
        <Page title="New Label Set" path={[{label: 'Label Sets', to: '/label-sets'}]}>
            <EntityForm
                initialValues={initialValues}
                schema={schema}
                onSubmit={async values => {
                    await addLabelSet(values).unwrap();
                    await navigate('/label-sets', {replace: true});
                }}
            >
                <TextField name="name" label="Label Set Name"/>
                <TextField name="description" label="Label Set Description"/>
                <SwitchField name="isPublic" label="Everyone can use it"/>
                <LabelsField/>
            </EntityForm>
        </Page>
    );
}

function LabelsField() {
    const [{value: labels}, , {setValue}] = useField<LabelNames[]>('labels');
    const [source, setSource] = useState<'file' | 'manual'>('file');

    return (
        <>
            <Box sx={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1}}>
                <Typography variant="h2">Labels{labels.length > 0 && ` (${labels.length})`}</Typography>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    aria-label="Where the labels come from"
                    value={source}
                    onChange={(_, value: typeof source | null) => value && setSource(value)}
                >
                    <ToggleButton value="file" sx={{textTransform: 'none'}}>From a file</ToggleButton>
                    <ToggleButton value="manual" sx={{textTransform: 'none'}}>Type them in</ToggleButton>
                </ToggleButtonGroup>
            </Box>
            {source === 'manual'
                ? <LabelInput onAdd={label => setValue([...labels, label])}/>
                : <LabelFileInput onLoad={setValue}/>}
            {labels.length > 0 && (
                <List
                    style={{height: Math.min(380, labels.length * rowHeight)}}
                    rowComponent={LabelRow}
                    rowCount={labels.length}
                    rowHeight={rowHeight}
                    rowProps={{labels, onRemove: (index: number) => void setValue(labels.toSpliced(index, 1))}}
                />
            )}
        </>
    );
}

function LabelInput({onAdd}: {onAdd: (label: LabelNames) => void}) {
    const [name, setName] = useState('');
    const [altName, setAltName] = useState('');

    const add = () => {
        if (name.trim() === '') return;
        onAdd({name: name.trim(), altName: altName.trim()});
        setName('');
        setAltName('');
    };

    // Enter would submit the whole form.
    const addOnEnter = (event: React.KeyboardEvent) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        add();
    };

    return (
        <Box onKeyDown={addOnEnter} sx={{display: 'flex', flexDirection: {xs: 'column', sm: 'row'}, gap: 1.5}}>
            <MuiTextField
                id="label-name"
                label="Label Name"
                value={name}
                onChange={event => setName(event.target.value)}
            />
            <MuiTextField
                id="label-alt-name"
                label="Label Alternative Name"
                value={altName}
                onChange={event => setAltName(event.target.value)}
            />
            <Button variant="outlined" startIcon={<MdAdd/>} onClick={add} sx={{flex: 'none'}}>Add</Button>
        </Box>
    );
}

function LabelFileInput({onLoad}: {onLoad: (labels: LabelNames[]) => void}) {
    return (
        <FileDrop
            label="Label file"
            accept=".csv,.txt"
            hint="Every line holds a label and, after a comma, an optional alternative name such as a translation."
            onFiles={async ([file]) => onLoad(parseLabels(await file.text()))}
        />
    );
}

type LabelRowProps = {labels: LabelNames[]; onRemove: (index: number) => void};

function LabelRow({index, style, ariaAttributes, labels, onRemove}: RowComponentProps<LabelRowProps>) {
    const {name, altName} = labels[index];

    return (
        <div style={style} {...ariaAttributes}>
            <ListItem
                component="div"
                divider
                sx={{height: '100%'}}
                secondaryAction={
                    <IconButton edge="end" aria-label={`Remove ${name}`} onClick={() => onRemove(index)}>
                        <MdCancel/>
                    </IconButton>
                }
            >
                <ListItemText primary={name} secondary={altName}/>
            </ListItem>
        </div>
    );
}
