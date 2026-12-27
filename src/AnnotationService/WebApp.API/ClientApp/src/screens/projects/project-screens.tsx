import {Row} from 'react-bootstrap';
import {useNavigate, useParams} from 'react-router';
import {object, string} from 'yup';
import {EntityForm} from '../../components/forms/entity-form';
import {SelectField, TextField} from '../../components/forms/form-fields';
import {descriptiveName} from '../../components/forms/validation';
import {QueryResult} from '../../components/query-result';
import type {Project, ProjectInput} from '../../models/project';
import {
    useAddProjectMutation, useEditProjectMutation, useGetLabelSetsQuery, useGetProjectQuery
} from '../../services/api';

const schema = object({
    name: descriptiveName('project'),
    primaryLabelSetId: string().required('Must select a label set')
});

export function AddProject() {
    const [addProject] = useAddProjectMutation();
    return <ProjectForm onSubmit={project => addProject(project).unwrap()}/>;
}

export function EditProject() {
    const id = useParams().projectId!;
    // Editing must not start with outdated values.
    const {currentData, error, isFetching} = useGetProjectQuery(id, {refetchOnMountOrArgChange: true});
    const [editProject] = useEditProjectMutation();

    return (
        <QueryResult query={{data: isFetching ? undefined : currentData, error}}>
            {project => (
                <ProjectForm project={project} onSubmit={input => editProject({id, ...input}).unwrap()}/>
            )}
        </QueryResult>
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
            <Row><TextField name="name" label="Project Name"/></Row>
            <Row><TextField name="description" label="Project Description"/></Row>
            <Row>
                <SelectField
                    name="primaryLabelSetId"
                    label="Primary Label Set"
                    placeholder="Select a Label Set"
                    options={labelSets}
                />
            </Row>
            <Row>
                <SelectField
                    name="secondaryLabelSetId"
                    label="Secondary Label Set"
                    placeholder="Select a Label Set"
                    options={labelSets}
                />
            </Row>
        </EntityForm>
    );
}
