import {useNavigate, useParams} from 'react-router';
import {object, string} from 'yup';
import {EntityForm} from '../../components/forms/entity-form';
import {FieldRow, SelectField, TextField} from '../../components/forms/form-fields';
import {descriptiveName} from '../../components/forms/validation';
import {Page} from '../../components/page';
import {QueryResult} from '../../components/query-result';
import type {Project, ProjectInput} from '../../models/project';
import {
    useAddProjectMutation, useEditProjectMutation, useGetLabelSetsQuery, useGetProjectQuery
} from '../../services/api';

const path = [{label: 'Projects', to: '/projects'}];

const schema = object({
    name: descriptiveName('project'),
    primaryLabelSetId: string().required('Must select a label set')
});

export function AddProject() {
    const [addProject] = useAddProjectMutation();
    return (
        <Page title="New Project" path={path}>
            <ProjectForm onSubmit={project => addProject(project).unwrap()}/>
        </Page>
    );
}

export function EditProject() {
    const id = useParams().projectId!;
    // Editing must not start with outdated values.
    const {currentData, error, isFetching} = useGetProjectQuery(id, {refetchOnMountOrArgChange: true});
    const [editProject] = useEditProjectMutation();

    return (
        <Page title="Edit Project" path={path}>
            <QueryResult query={{data: isFetching ? undefined : currentData, error}}>
                {project => (
                    <ProjectForm project={project} onSubmit={input => editProject({id, ...input}).unwrap()}/>
                )}
            </QueryResult>
        </Page>
    );
}

type ProjectFormProps = {
    project?: Project;
    onSubmit: (project: ProjectInput) => Promise<unknown>;
};

function ProjectForm({project, onSubmit}: ProjectFormProps) {
    const {data: labelSets = []} = useGetLabelSetsQuery();
    const navigate = useNavigate();

    return (
        <EntityForm
            initialValues={{
                name: project?.name ?? '',
                description: project?.description ?? '',
                primaryLabelSetId: project?.primaryLabelSetId ?? '',
                secondaryLabelSetId: project?.secondaryLabelSetId ?? ''
            }}
            schema={schema}
            onSubmit={async values => {
                await onSubmit({...values, secondaryLabelSetId: values.secondaryLabelSetId || undefined});
                await navigate('/projects', {replace: true});
            }}
        >
            <TextField name="name" label="Project Name"/>
            <TextField name="description" label="Project Description"/>
            <FieldRow>
                <SelectField name="primaryLabelSetId" label="Primary Label Set" options={labelSets}/>
                <SelectField
                    name="secondaryLabelSetId"
                    label="Secondary Label Set"
                    emptyLabel="None"
                    options={labelSets}
                />
            </FieldRow>
        </EntityForm>
    );
}
