import {
    Dialog, DialogContent, DialogTitle, IconButton, List, ListItem, ListItemText, Typography
} from '@mui/material';
import {MdCancel, MdClose} from 'react-icons/md';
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
        <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>Share your project</DialogTitle>
            <IconButton aria-label="Close" onClick={onClose} sx={{position: 'absolute', top: 12, right: 12}}>
                <MdClose/>
            </IconButton>
            <DialogContent>
                <QueryResult query={shares}>
                    {people => (
                        <>
                            {/* The key empties the form once the project has been shared. */}
                            <EntityForm
                                isPlain
                                key={people.length}
                                submitLabel="Share"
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
                                />
                            </EntityForm>
                            {people.length > 0 && <Typography variant="h2" sx={{mt: 3}}>Shared with</Typography>}
                            <List disablePadding>
                                {people.map(({userId, userName, email}) => (
                                    <ListItem
                                        key={userId}
                                        divider
                                        disableGutters
                                        secondaryAction={
                                            <IconButton
                                                edge="end"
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
            </DialogContent>
        </Dialog>
    );
}
