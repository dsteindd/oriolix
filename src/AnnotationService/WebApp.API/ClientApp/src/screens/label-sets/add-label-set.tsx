import {IconButton, ListItem, ListItemText, Tooltip} from '@mui/material';
import {green} from '@mui/material/colors';
import {useField} from 'formik';
import {useState} from 'react';
import {Col, Form, Row} from 'react-bootstrap';
import {MdCancel, MdCheck, MdHelp} from 'react-icons/md';
import {useNavigate} from 'react-router';
import {List, type RowComponentProps} from 'react-window';
import {array, object, string} from 'yup';
import {EntityForm} from '../../components/forms/entity-form';
import {SwitchField, TextField} from '../../components/forms/form-fields';
import {descriptiveName} from '../../components/forms/validation';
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

const initialValues: LabelSetInput = {name: '', description: '', isPublic: false, labels: []};

export function AddLabelSet() {
    const [addLabelSet] = useAddLabelSetMutation();
    const navigate = useNavigate();

    return (
        <EntityForm
            initialValues={initialValues}
            schema={schema}
            onSubmit={async values => {
                await addLabelSet(values).unwrap();
                await navigate('/label-sets', {replace: true});
            }}
        >
            <Row>
                <TextField name="name" label="Label Set Name" placeholder="Enter a name for your label set"/>
                <TextField
                    name="description"
                    label="Label Set Description"
                    placeholder="Enter a description for your label set"
                />
            </Row>
            <Row><SwitchField name="isPublic" label="Make label set public"/></Row>
            <hr/>
            <LabelsField/>
        </EntityForm>
    );
}

function LabelsField() {
    const [{value: labels}, , {setValue}] = useField<LabelNames[]>('labels');
    const [source, setSource] = useState<'file' | 'manual'>('file');

    return (
        <>
            <div className="mb-3">
                <Form.Check
                    inline
                    type="radio"
                    id="manual-entry"
                    label="Manual Label Entry"
                    checked={source === 'manual'}
                    onChange={() => setSource('manual')}
                />
                <Form.Check
                    inline
                    type="radio"
                    id="file-upload"
                    label="File Upload"
                    checked={source === 'file'}
                    onChange={() => setSource('file')}
                />
            </div>
            {source === 'manual'
                ? <LabelInput onAdd={label => setValue([...labels, label])}/>
                : <LabelFileInput onLoad={setValue}/>}
            {labels.length > 0 && <h5>Your Labels ({labels.length})</h5>}
            <List
                className="mb-3"
                style={{height: Math.min(380, labels.length * 76), maxWidth: 520}}
                rowComponent={LabelRow}
                rowCount={labels.length}
                rowHeight={76}
                rowProps={{labels, onRemove: (index: number) => void setValue(labels.toSpliced(index, 1))}}
            />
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
        <Row className="mb-3" onKeyDown={addOnEnter}>
            <Col md="3">
                <Form.Group className="mb-3" controlId="label-name">
                    <Form.Label>Label Name</Form.Label>
                    <Form.Control
                        value={name}
                        placeholder="New Label Name"
                        onChange={event => setName(event.target.value)}
                    />
                </Form.Group>
                <Form.Group controlId="label-alt-name">
                    <Form.Label>Label Alternative Name</Form.Label>
                    <Form.Control
                        value={altName}
                        placeholder="New Label AltName"
                        onChange={event => setAltName(event.target.value)}
                    />
                </Form.Group>
            </Col>
            <Col md="1" className="d-flex align-items-end">
                <IconButton
                    aria-label="Add label"
                    sx={{backgroundColor: green[200], '&:hover': {backgroundColor: green[400]}}}
                    onClick={add}
                >
                    <MdCheck/>
                </IconButton>
            </Col>
        </Row>
    );
}

function LabelFileInput({onLoad}: {onLoad: (labels: LabelNames[]) => void}) {
    return (
        <Row className="mb-3">
            <Form.Group as={Col} md="4" controlId="label-file">
                <Form.Label>
                    Label Names & AltNames
                    <Tooltip
                        title={'Upload a file with 2 columns. The first column should be the label name and the second '
                            + 'column should be the alternative name (e.g. translation). Label name and alternative '
                            + 'name should be separated by comma.'}
                    >
                        <IconButton aria-label="Help"><MdHelp/></IconButton>
                    </Tooltip>
                </Form.Label>
                <Form.Control
                    type="file"
                    accept=".csv,.txt"
                    onChange={async event => {
                        const file = (event.currentTarget as HTMLInputElement).files?.[0];
                        if (file) onLoad(parseLabels(await file.text()));
                    }}
                />
            </Form.Group>
        </Row>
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
