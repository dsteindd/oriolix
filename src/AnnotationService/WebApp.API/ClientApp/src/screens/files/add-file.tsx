import {CheckCircle, Close, Error as ErrorIcon} from '@mui/icons-material';
import {
    Alert, Box, Divider, IconButton, LinearProgress, Paper, TextField as MuiTextField, Typography
} from '@mui/material';
import {useFormikContext} from 'formik';
import {useEffect, useRef, useState} from 'react';
import {useNavigate, useParams} from 'react-router';
import {array, number, object} from 'yup';
import {useReportErrors} from '../../components/error-toast';
import {FileDrop} from '../../components/file-drop';
import {EntityForm} from '../../components/forms/entity-form';
import {FieldRow, TextField} from '../../components/forms/form-fields';
import {fileExtension} from '../../components/forms/validation';
import {MapInput} from '../../components/map-input';
import {Page} from '../../components/page';
import {useAddFileMutation, useGetProjectQuery} from '../../services/api';
import {errorMessage} from '../../services/base-query';
import {recordingStartFromFileName, toDateTimeInput} from './recording-start';

type Recording = {
    id: string;
    content: File;
    /** The way the input for it writes it, empty if it is not known. */
    start: string;
};

type FormValues = {
    recordings: Recording[];
    // Number inputs are empty strings as long as nothing has been entered.
    latitude: number | '';
    longitude: number | '';
};

type Upload = {state: 'sending'; share: number} | {state: 'done'} | {state: 'failed'; message: string};
type Uploads = Record<string, Upload | undefined>;

const extensions = ['wav', 'mp3', 'flac'];
const emptyAsMissing = (value: unknown, original: unknown) => (original === '' ? undefined : value);

const schema = object({
    recordings: array().min(1),
    latitude: number().transform(emptyAsMissing).min(-90, 'From -90 to 90').max(90, 'From -90 to 90'),
    longitude: number().transform(emptyAsMissing).min(-180, 'From -180 to 180').max(180, 'From -180 to 180')
});

const initialValues: FormValues = {recordings: [], latitude: '', longitude: ''};
const count = (amount: number) => (amount === 1 ? '1 recording' : `${amount} recordings`);

export default function AddFile() {
    const projectId = useParams().projectId!;
    const {data: project} = useGetProjectQuery(projectId);
    const navigate = useNavigate();
    const {uploads, uploadAll} = useUploads(projectId);
    const listPath = `/projects/${projectId}/files`;

    return (
        <Page
            title="Add Recordings"
            path={[{label: 'Projects', to: '/projects'}, {label: project?.name ?? 'Recordings', to: listPath}]}
        >
            <EntityForm
                initialValues={initialValues}
                schema={schema}
                submitLabel={({recordings}) => {
                    const open = recordings.filter(({id}) => uploads[id]?.state !== 'done').length;
                    return open === 0 ? 'Upload' : `Upload ${count(open)}`;
                }}
                onSubmit={async values => {
                    if (await uploadAll(values)) await navigate(listPath, {replace: true});
                }}
            >
                <Fields uploads={uploads}/>
            </EntityForm>
        </Page>
    );
}

/** Uploads one recording after the other. It goes on when the page is left, then errors are shown elsewhere. */
function useUploads(projectId: string) {
    const [addFile] = useAddFileMutation();
    const [uploads, setUploads] = useState<Uploads>({});
    const reportErrors = useReportErrors();
    const isOpen = useRef(false);

    useEffect(() => {
        isOpen.current = true;
        return () => {
            isOpen.current = false;
        };
    }, []);

    /** Tells whether to leave the page. Recordings that have been uploaded already are not sent again. */
    const uploadAll = async ({recordings, latitude, longitude}: FormValues): Promise<boolean> => {
        const set = (id: string, upload: Upload) => setUploads(current => ({...current, [id]: upload}));
        const open = recordings.filter(({id}) => uploads[id]?.state !== 'done');
        let failures = 0;

        window.addEventListener('beforeunload', warn);
        for (const {id, content, start} of open) {
            set(id, {state: 'sending', share: 0});
            try {
                await addFile({
                    projectId,
                    content,
                    latitude: latitude === '' ? undefined : latitude,
                    longitude: longitude === '' ? undefined : longitude,
                    startedOn: start ? new Date(start) : undefined,
                    onProgress: share => set(id, {state: 'sending', share})
                }).unwrap();
                set(id, {state: 'done'});
            } catch (error) {
                failures++;
                set(id, {state: 'failed', message: errorMessage(error)});
            }
        }
        window.removeEventListener('beforeunload', warn);

        if (failures === 0) return isOpen.current;
        const error = new Error(`${failures} of ${count(open.length)} could not be uploaded.`);
        if (isOpen.current) throw error;
        void reportErrors(Promise.reject(error));
        return false;
    };

    return {uploads, uploadAll};
}

/** Browsers then ask before they close the page and with it the upload. */
const warn = (event: BeforeUnloadEvent) => event.preventDefault();

function Fields({uploads}: {uploads: Uploads}) {
    const {values, setValues, isSubmitting} = useFormikContext<FormValues>();
    const {recordings, latitude, longitude} = values;
    const [rejected, setRejected] = useState<string[]>([]);

    const add = (files: File[]) => {
        const isSupported = ({name}: File) => extensions.includes(fileExtension(name) ?? '');
        setRejected(files.filter(file => !isSupported(file)).map(({name}) => name));
        void setValues(current => {
            const known = new Set(current.recordings.map(({id}) => id));
            const added = files
                .filter(isSupported)
                .map(withType)
                .map(content => {
                    const start = recordingStartFromFileName(content.name);
                    return {id: idOf(content), content, start: start ? toDateTimeInput(start) : ''};
                })
                .filter(({id}) => !known.has(id));
            return {...current, recordings: [...current.recordings, ...added]};
        });
    };
    const setStart = (id: string, start: string) => void setValues(current => ({
        ...current,
        recordings: current.recordings.map(recording => (recording.id === id ? {...recording, start} : recording))
    }));
    const remove = (id: string) => void setValues(current => ({
        ...current,
        recordings: current.recordings.filter(recording => recording.id !== id)
    }));

    return (
        <>
            <FileDrop
                multiple
                label="Drop recordings here, or click to choose them"
                hint="WAV, MP3 or FLAC. The start is read from names like 20220514_063000.wav."
                accept={extensions.map(extension => `.${extension}`).join()}
                disabled={isSubmitting}
                onFiles={add}
            />
            {rejected.length > 0 && (
                <Alert severity="warning" onClose={() => setRejected([])}>
                    Only WAV, MP3 and FLAC files can be used. Left out: {rejected.join(', ')}
                </Alert>
            )}
            {recordings.length > 0 && (
                <Paper variant="outlined" component="ul" sx={{m: 0, p: 0, listStyle: 'none'}}>
                    {recordings.map((recording, index) => (
                        <li key={recording.id}>
                            {index > 0 && <Divider/>}
                            <RecordingRow
                                recording={recording}
                                upload={uploads[recording.id]}
                                isLocked={isSubmitting || uploads[recording.id]?.state === 'done'}
                                onStartChange={start => setStart(recording.id, start)}
                                onRemove={() => remove(recording.id)}
                            />
                        </li>
                    ))}
                </Paper>
            )}
            <div>
                <Typography variant="h2">Where was this recorded?</Typography>
                <Typography variant="body2" color="textSecondary">
                    Optional, and the same for all recordings above. You can also click on the map.
                </Typography>
            </div>
            <FieldRow>
                <TextField name="latitude" type="number" label="Latitude"/>
                <TextField name="longitude" type="number" label="Longitude"/>
            </FieldRow>
            <MapInput
                marker={latitude === '' || longitude === '' ? undefined : [latitude, longitude]}
                onSelect={([newLatitude, newLongitude]) => {
                    void setValues(current => ({...current, latitude: newLatitude, longitude: newLongitude}));
                }}
            />
        </>
    );
}

type RecordingRowProps = {
    recording: Recording;
    upload?: Upload;
    isLocked: boolean;
    onStartChange: (start: string) => void;
    onRemove: () => void;
};

function RecordingRow({recording: {content, start}, upload, isLocked, onStartChange, onRemove}: RecordingRowProps) {
    return (
        <Box sx={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, p: 1.5}}>
            <Box sx={{flex: '1 1 200px', minWidth: 0}}>
                <Typography variant="body2" noWrap title={content.name}>{content.name}</Typography>
                <Typography variant="caption" color={upload?.state === 'failed' ? 'error' : 'textSecondary'}>
                    {describe(content, upload)}
                </Typography>
                {upload?.state === 'sending' && (
                    <LinearProgress
                        aria-label={`Uploading ${content.name}`}
                        // The server still checks the file after all of it has been sent.
                        variant={upload.share < 1 ? 'determinate' : 'indeterminate'}
                        value={upload.share * 100}
                        sx={{mt: 0.5}}
                    />
                )}
            </Box>
            <MuiTextField
                type="datetime-local"
                label="Recording start"
                value={start}
                disabled={isLocked}
                onChange={event => onStartChange(event.target.value)}
                slotProps={{inputLabel: {shrink: true}, htmlInput: {step: 1}}}
                sx={{width: 250}}
            />
            <Box sx={{width: 36, display: 'grid', placeItems: 'center'}}>
                {upload?.state === 'done' && <CheckCircle color="success" aria-label="Uploaded"/>}
                {upload?.state === 'failed' && isLocked && <ErrorIcon color="error"/>}
                {!isLocked && (
                    <IconButton size="small" aria-label={`Remove ${content.name}`} onClick={onRemove}>
                        <Close fontSize="small"/>
                    </IconButton>
                )}
            </Box>
        </Box>
    );
}

function describe(content: File, upload?: Upload): string {
    if (upload?.state === 'failed') return upload.message;
    if (upload?.state === 'done') return 'Uploaded';
    if (upload?.state === 'sending') {
        return upload.share < 1 ? `Uploading, ${Math.floor(upload.share * 100)}%` : 'Checking the file';
    }
    return `${(content.size / 1e6).toFixed(1)} MB`;
}

/** Not every system knows the types of audio files, but the server asks for them. */
function withType(file: File): File {
    if (file.type) return file;
    return new File([file], file.name, {type: `audio/${fileExtension(file.name)}`, lastModified: file.lastModified});
}

/** The same file is not added twice. */
const idOf = ({name, size, lastModified}: File) => `${name}/${size}/${lastModified}`;
