import {Email, RemoveModerator, Shield} from '@mui/icons-material';
import {Checkbox, IconButton} from '@mui/material';
import {MdPerson} from 'react-icons/md';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemList} from '../../components/item-list';
import {Page} from '../../components/page';
import {QueryResult} from '../../components/query-result';
import {useGetUsersQuery, useSetAdminMutation} from '../../services/api';

export function UserOverview() {
    const users = useGetUsersQuery();
    const [setAdmin, {isLoading}] = useSetAdminMutation();
    const reportErrors = useReportErrors();

    return (
        <Page title="Users">
            <QueryResult query={users}>
                {items => (
                    <ItemList>
                        {items.map(({id, fullName, mail, roles}) => (
                            <Item
                                key={id}
                                icon={<MdPerson/>}
                                primary={fullName}
                                secondary={mail}
                                action={
                                    <>
                                        <Checkbox
                                            icon={<RemoveModerator/>}
                                            checkedIcon={<Shield/>}
                                            checked={roles.includes('Admin')}
                                            disabled={isLoading}
                                            slotProps={{input: {'aria-label': `${fullName} is an administrator`}}}
                                            onChange={event => reportErrors(
                                                setAdmin({userId: id, shouldBeAdmin: event.target.checked}).unwrap()
                                            )}
                                        />
                                        <IconButton href={`mailto:${mail}`} aria-label={`Send a mail to ${fullName}`}>
                                            <Email/>
                                        </IconButton>
                                    </>
                                }
                            />
                        ))}
                    </ItemList>
                )}
            </QueryResult>
        </Page>
    );
}
