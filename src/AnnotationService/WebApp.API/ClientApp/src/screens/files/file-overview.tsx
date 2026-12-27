import {useState} from 'react';
import {MdDelete, MdDownload, MdOutlineAudiotrack, MdRefresh} from 'react-icons/md';
import {useLocation, useNavigate, useParams} from 'react-router';
import {ConfirmDeletion} from '../../components/confirm-deletion';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemMenu} from '../../components/item-list';
import {Overview} from '../../components/overview';
import type {AudioFile, AudioFileStatus} from '../../models/audio-file';
import {
    api, useDeleteFileMutation, useGetFilesQuery, useGetProjectQuery, useRetryPreprocessingMutation
} from '../../services/api';
import {downloads} from '../../services/urls';
import {fileListing} from './file-listing';

const pollingInterval = 2000;

const messages: Partial<Record<AudioFileStatus, string>> = {
    Overdue: 'Processing takes longer than usual. You can start it again.',
    Failed: 'This file could not be processed. It may be damaged.'
};

const describe = ({numAnnotations, startedOn}: AudioFile) => [
    numAnnotations === 1 ? '1 annotation' : `${numAnnotations} annotations`,
    startedOn && `recorded ${new Date(startedOn).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'})}`
].filter(Boolean).join(', ');

const isWaitingFor = ({status}: AudioFile) => status === 'Processing' || status === 'Overdue';

export function FileOverview() {
    const projectId = useParams().projectId!;
    const {data: project} = useGetProjectQuery(projectId);

    // New files cannot be opened until the worker has prepared them.
    const {isWaiting} = api.endpoints.getFiles.useQueryState(projectId, {
        selectFromResult: ({data}) => ({isWaiting: data?.some(isWaitingFor) ?? false})
    });
    const files = useGetFilesQuery(projectId, {
        pollingInterval: isWaiting ? pollingInterval : 0,
        skipPollingIfUnfocused: true
    });

    return (
        <Overview
            title={project?.name ?? 'Recordings'}
            path={[{label: 'Projects', to: '/projects'}]}
            query={files}
            listing={fileListing}
            addLabel="Add Recordings"
            addPath={`/projects/${projectId}/add-file`}
            emptyText="There are no recordings here yet. Start by adding some."
            renderItem={file => <FileItem key={file.id} file={file} canDelete={project?.isOwner ?? false}/>}
        />
    );
}

function FileItem({file, canDelete}: {file: AudioFile; canDelete: boolean}) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteFile] = useDeleteFileMutation();
    const [retry] = useRetryPreprocessingMutation();
    const reportErrors = useReportErrors();
    const navigate = useNavigate();
    // The next recording is then the next one of the list as it is searched and sorted now.
    const {search} = useLocation();
    const isReady = file.status === 'Ready';
    const canRetry = file.status === 'Overdue' || file.status === 'Failed';

    return (
        <>
            <Item
                icon={<MdOutlineAudiotrack/>}
                primary={file.name}
                secondary={messages[file.status] ?? describe(file)}
                disabled={!isReady}
                busy={isWaitingFor(file)}
                onClick={() => navigate(`/projects/${file.projectId}/files/${file.id}${search}`)}
                action={
                    <ItemMenu
                        label={`Actions for ${file.name}`}
                        disabled={!isReady && !canRetry}
                        entries={[
                            ...(canRetry ? [{
                                label: 'Process Again',
                                icon: <MdRefresh/>,
                                onClick: () => void reportErrors(retry(file.id).unwrap())
                            }] : []),
                            {
                                label: 'Delete',
                                icon: <MdDelete/>,
                                disabled: !canDelete,
                                onClick: () => setIsDeleting(true)
                            },
                            {
                                label: 'Download Audio',
                                icon: <MdDownload/>,
                                downloadUrl: downloads.audio(file.id)
                            },
                            {
                                label: 'Download Annotations (.json)',
                                icon: <MdDownload/>,
                                disabled: file.numAnnotations === 0,
                                downloadUrl: downloads.fileAnnotations(file.projectId, file.id)
                            }
                        ]}
                    />
                }
            />
            {isDeleting && (
                <ConfirmDeletion
                    kind="audio file"
                    name={file.name}
                    consequence="This will also delete all annotations within the file!"
                    onConfirm={() => reportErrors(deleteFile(file.id).unwrap())}
                    onClose={() => setIsDeleting(false)}
                />
            )}
        </>
    );
}
