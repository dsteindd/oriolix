import {IconButton, List, ListItem, ListItemText, ListSubheader} from '@mui/material';
import {Modal} from 'react-bootstrap';
import {MdCancel} from 'react-icons/md';
import {object, string} from 'yup';
import {useReportErrors} from '../../components/error-toast';
import {EntityForm} from '../../components/forms/entity-form';
import {TextField} from '../../components/forms/form-fields';
import {QueryResult} from '../../components/query-result';
import {useGetSharesQuery, useShareMutation, useUnshareMutation} from '../../services/api';

export function ShareDialog({projectId, onClose}: {projectId: string; onClose: () => void}) {
    const shares = useGetSharesQuery(projectId);
    const [share] = useShareMutation();
    const [unshare] = useUnshareMutation();
    const reportErrors = useReportErrors();

    return (
        <Modal show onHide={onClose}>
            <Modal.Header closeButton>
                <Modal.Title>Share your project</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <QueryResult query={shares}>
                    {people => (
                        <>
                            {/* The key empties the form once the project has been shared. */}
                            <EntityForm
                                key={people.length}
                                initialValues={{mail: ''}}
                                schema={object({
                                    mail: string()
                                        .required('Please enter a mail address')
                                        .email('Invalid mail address')
                                        .notOneOf(people.map(person => person.email), 'Already shared with this mail')
                                })}
                                onSubmit={({mail}) => share({projectId, mail}).unwrap()}
                            >
                                <TextField
                                    name="mail"
                                    type="email"
                                    label="Email address"
                                    placeholder="max.mustermann@muster.de"
                                    md={12}
                                />
                            </EntityForm>
                            <List subheader={<ListSubheader>Shared with:</ListSubheader>}>
                                {people.map(({userId, userName, email}) => (
                                    <ListItem
                                        key={userId}
                                        divider
                                        secondaryAction={
                                            <IconButton
                                                aria-label={`Stop sharing with ${userName}`}
                                                onClick={() => reportErrors(unshare({projectId, userId}).unwrap())}
                                            >
                                                <MdCancel/>
                                            </IconButton>
                                        }
                                    >
                                        <ListItemText primary={userName} secondary={email}/>
                                    </ListItem>
                                ))}
                            </List>
                        </>
                    )}
                </QueryResult>
            </Modal.Body>
        </Modal>
    );
}
