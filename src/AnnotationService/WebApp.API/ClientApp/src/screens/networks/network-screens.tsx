import {useNavigate, useParams} from 'react-router';
import {object, string} from 'yup';
import {EntityForm} from '../../components/forms/entity-form';
import {FieldRow, FileField, SwitchField, TextField} from '../../components/forms/form-fields';
import {descriptiveName, requiredFile} from '../../components/forms/validation';
import {Page} from '../../components/page';
import {QueryResult} from '../../components/query-result';
import {useAddNetworkMutation, useEditNetworkMutation, useGetNetworkQuery} from '../../services/api';

const path = [{label: 'Networks', to: '/networks'}];

const editSchema = object({
    name: descriptiveName('network'),
    description: string()
        .required('Please describe your network')
        .max(1200, 'Please choose a description with at most 1200 characters')
});

const addSchema = editSchema.shape({
    networkFile: requiredFile(['h5']),
    labelFile: requiredFile(['txt'])
});

type UploadValues = {
    name: string;
    description: string;
    isPublic: boolean;
    networkFile?: File;
    labelFile?: File;
};

const emptyUpload: UploadValues = {
    name: '',
    description: '',
    isPublic: false,
    networkFile: undefined,
    labelFile: undefined
};

export function AddNetwork() {
    const [addNetwork] = useAddNetworkMutation();
    const navigate = useNavigate();

    return (
        <Page title="New Network" path={path}>
            <EntityForm
                initialValues={emptyUpload}
                schema={addSchema}
                onSubmit={async ({networkFile, labelFile, ...network}) => {
                    await addNetwork({...network, networkFile: networkFile!, labelFile: labelFile!}).unwrap();
                    await navigate('/networks', {replace: true});
                }}
            >
                <DescriptionFields/>
                <FieldRow>
                    <FileField name="networkFile" label="Model File" accept=".h5"/>
                    <FileField name="labelFile" label="Label File" accept=".txt"/>
                </FieldRow>
            </EntityForm>
        </Page>
    );
}

export function EditNetwork() {
    const id = useParams().networkId!;
    const {currentData, error, isFetching} = useGetNetworkQuery(id, {refetchOnMountOrArgChange: true});
    const [editNetwork] = useEditNetworkMutation();
    const navigate = useNavigate();

    return (
        <Page title="Edit Network" path={path}>
            <QueryResult query={{data: isFetching ? undefined : currentData, error}}>
                {({name, description, isPublic}) => (
                    <EntityForm
                        initialValues={{name, description: description ?? '', isPublic}}
                        schema={editSchema}
                        onSubmit={async values => {
                            await editNetwork({id, ...values}).unwrap();
                            await navigate('/networks', {replace: true});
                        }}
                    >
                        <DescriptionFields/>
                    </EntityForm>
                )}
            </QueryResult>
        </Page>
    );
}

function DescriptionFields() {
    return (
        <>
            <TextField name="name" label="Network Name"/>
            <TextField name="description" label="Network Description" rows={3}/>
            <SwitchField name="isPublic" label="Everyone can use it"/>
        </>
    );
}
