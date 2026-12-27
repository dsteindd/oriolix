import {useState} from 'react';
import {MdDelete, MdDownload, MdOutlineAudiotrack} from 'react-icons/md';
import {useNavigate, useParams} from 'react-router';
import {ConfirmDeletion} from '../../components/confirm-deletion';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemList, ItemMenu} from '../../components/item-list';
import {Overview} from '../../components/overview';
import type {AudioFile} from '../../models/audio-file';
import {api, useDeleteFileMutation, useGetFilesQuery, useGetProjectQuery} from '../../services/api';
import {downloads} from '../../services/urls';

const pollingInterval = 2000;

export function FileOverview() {
    const projectId = useParams().projectId!;
    const {data: project} = useGetProjectQuery(projectId);

    // New files cannot be opened until the worker has prepared them.
    const {isWaiting} = api.endpoints.getFiles.useQueryState(projectId, {
        selectFromResult: ({data}) => ({isWaiting: data?.some(file => !file.isPreprocessingFinished) ?? false})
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
    const reportErrors = useReportErrors();
    const navigate = useNavigate();
    const isReady = file.isPreprocessingFinished;

    return (
        <>
            <Item
                icon={<MdOutlineAudiotrack/>}
                primary={file.name}
                secondary={`${file.numAnnotations} annotations`}
                disabled={!isReady}
                busy={!isReady}
                onClick={() => navigate(`/projects/${file.projectId}/files/${file.id}`)}
                action={
                    <ItemMenu
                        label={`Actions for ${file.name}`}
                        disabled={!isReady}
                        entries={[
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
