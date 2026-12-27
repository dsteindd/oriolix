import {useState} from 'react';
import {MdDelete, MdDownload, MdEdit, MdOutlineCollections, MdShare} from 'react-icons/md';
import {useNavigate} from 'react-router';
import {ConfirmDeletion} from '../../components/confirm-deletion';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemMenu} from '../../components/item-list';
import {byText, type Listing} from '../../components/listing';
import {Overview} from '../../components/overview';
import type {Project} from '../../models/project';
import {useDeleteProjectMutation, useGetProjectsQuery} from '../../services/api';
import {downloads} from '../../services/urls';
import {ShareDialog} from './share-dialog';

const listing: Listing<Project> = {
    textOf: ({name, description, ownerName}) => [name, description, ownerName].join(' '),
    sortings: {
        name: {label: 'Name', compare: byText(({name}) => name)},
        owner: {label: 'Owned first', compare: (a, b) => Number(b.isOwner) - Number(a.isOwner)}
    }
};

export function ProjectOverview() {
    const projects = useGetProjectsQuery();

    return (
        <Overview
            title="Projects"
            query={projects}
            listing={listing}
            addLabel="Add Project"
            addPath="/add-project"
            emptyText="A project holds your recordings and the labels for them. Start by adding one."
            renderItem={project => <ProjectItem key={project.id} project={project}/>}
        />
    );
}

function ProjectItem({project}: {project: Project}) {
    const [dialog, setDialog] = useState<'share' | 'delete'>();
    const [deleteProject] = useDeleteProjectMutation();
    const reportErrors = useReportErrors();
    const navigate = useNavigate();

    return (
        <>
            <Item
                icon={<MdOutlineCollections/>}
                primary={project.name}
                secondary={project.isOwner ? 'Owned' : `Shared (by ${project.ownerName})`}
                onClick={() => navigate(`/projects/${project.id}/files`)}
                action={
                    <ItemMenu
                        label={`Actions for ${project.name}`}
                        disabled={!project.isOwner}
                        entries={[
                            {label: 'Share', icon: <MdShare/>, onClick: () => setDialog('share')},
                            {
                                label: 'Download Annotations (.json)',
                                icon: <MdDownload/>,
                                downloadUrl: downloads.projectAnnotations(project.id)
                            },
                            {
                                label: 'Edit',
                                icon: <MdEdit/>,
                                onClick: () => navigate(`/projects/${project.id}/edit`)
                            },
                            {label: 'Delete', icon: <MdDelete/>, onClick: () => setDialog('delete')}
                        ]}
                    />
                }
            />
            {dialog === 'share' && <ShareDialog projectId={project.id} onClose={() => setDialog(undefined)}/>}
            {dialog === 'delete' && (
                <ConfirmDeletion
                    kind="project"
                    name={project.name}
                    consequence="This will also delete all files and annotations within the project!"
                    onConfirm={() => reportErrors(deleteProject(project.id).unwrap())}
                    onClose={() => setDialog(undefined)}
                />
            )}
        </>
    );
}
