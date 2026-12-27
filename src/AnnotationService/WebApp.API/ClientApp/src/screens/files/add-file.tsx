import {useFormikContext} from 'formik';
import {Row} from 'react-bootstrap';
import {useNavigate, useParams} from 'react-router';
import {date, number, object} from 'yup';
import {EntityForm} from '../../components/forms/entity-form';
import {FileField, TextField} from '../../components/forms/form-fields';
import {requiredFile} from '../../components/forms/validation';
import {MapInput} from '../../components/map-input';
import {useAddFileMutation} from '../../services/api';
import {recordingStartFromFileName, toDateTimeInput} from './recording-start';

type FormValues = {
    file?: File;
    // Number inputs are empty strings as long as nothing has been entered.
    latitude: number | '';
    longitude: number | '';
    recordingStart: string;
};

const emptyAsMissing = (value: unknown, original: unknown) => (original === '' ? undefined : value);

const schema = object({
    file: requiredFile(['wav', 'mp3', 'flac']),
    latitude: number().transform(emptyAsMissing).min(-90).max(90),
    longitude: number().transform(emptyAsMissing).min(-180).max(180),
    recordingStart: date().transform(emptyAsMissing)
});

export default function AddFile() {
    const projectId = useParams().projectId!;
    const [addFile] = useAddFileMutation();
    const navigate = useNavigate();

    const initialValues: FormValues = {
        file: undefined,
        latitude: '',
        longitude: '',
        recordingStart: toDateTimeInput(new Date())
    };

    return (
        <EntityForm
            initialValues={initialValues}
            schema={schema}
            onSubmit={async ({file, latitude, longitude, recordingStart}) => {
                await addFile({
                    projectId,
                    content: file!,
                    latitude: latitude === '' ? undefined : latitude,
                    longitude: longitude === '' ? undefined : longitude,
                    startedOn: recordingStart ? new Date(recordingStart) : undefined
                }).unwrap();
                await navigate(`/projects/${projectId}/files`, {replace: true});
            }}
        >
            <Fields/>
        </EntityForm>
    );
}

function Fields() {
    const {values, setValues, setFieldValue} = useFormikContext<FormValues>();
    const {latitude, longitude} = values;

    return (
        <>
            <Row>
                <FileField
                    name="file"
                    label="File"
                    accept=".wav,.mp3,.flac"
                    onSelect={file => {
                        const start = recordingStartFromFileName(file.name);
                        if (start) void setFieldValue('recordingStart', toDateTimeInput(start));
                    }}
                />
            </Row>
            <Row>
                <TextField name="latitude" type="number" label="Latitude"/>
                <TextField name="longitude" type="number" label="Longitude"/>
            </Row>
            <Row>
                <TextField name="recordingStart" type="datetime-local" label="Recording Start"/>
            </Row>
            <MapInput
                marker={latitude === '' || longitude === '' ? undefined : [latitude, longitude]}
                onSelect={([newLatitude, newLongitude]) => {
                    void setValues(current => ({...current, latitude: newLatitude, longitude: newLongitude}));
                }}
            />
        </>
    );
}
