import {useState} from 'react';
import {MdDelete, MdDownload, MdOutlineAudiotrack, MdRefresh} from 'react-icons/md';
import {useNavigate, useParams} from 'react-router';
import {ConfirmDeletion} from '../../components/confirm-deletion';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemList, ItemMenu} from '../../components/item-list';
import {Overview} from '../../components/overview';
import type {AudioFile, AudioFileStatus} from '../../models/audio-file';
import {
    api, useDeleteFileMutation, useGetFilesQuery, useGetProjectQuery, useRetryPreprocessingMutation
} from '../../services/api';
import {downloads} from '../../services/urls';

const pollingInterval = 2000;

const messages: Partial<Record<AudioFileStatus, string>> = {
    Overdue: 'Processing takes longer than usual. You can start it again.',
    Failed: 'This file could not be processed. It may be damaged.'
};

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
            query={files}
            addLabel="Add File"
            addPath={`/projects/${projectId}/add-file`}
            emptyText="Looks pretty plain. Try adding some files..."
        >
            {items => (
                <ItemList title="Audio Files">
                    {items.map(file => (
                        <FileItem key={file.id} file={file} canDelete={project?.isOwner ?? false}/>
                    ))}
                </ItemList>
            )}
        </Overview>
    );
}

function FileItem({file, canDelete}: {file: AudioFile; canDelete: boolean}) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteFile] = useDeleteFileMutation();
    const [retry] = useRetryPreprocessingMutation();
    const reportErrors = useReportErrors();
    const navigate = useNavigate();
    const isReady = file.status === 'Ready';
    const canRetry = file.status === 'Overdue' || file.status === 'Failed';

    return (
        <>
            <Item
                icon={<MdOutlineAudiotrack/>}
                primary={file.name}
                secondary={messages[file.status] ?? `${file.numAnnotations} annotations`}
                disabled={!isReady}
                busy={isWaitingFor(file)}
                onClick={() => navigate(`/projects/${file.projectId}/files/${file.id}`)}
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
