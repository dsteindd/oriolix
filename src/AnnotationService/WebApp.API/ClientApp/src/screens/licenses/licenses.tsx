import {Link, List, ListItem, ListItemText} from '@mui/material';
import {Page} from '../../components/page';
import licenses from 'virtual:licenses';

export default function Licenses() {
    return (
        <Page title="Licenses">
            <List>
                {licenses.map(({name, version, license, url}) => (
                    <ListItem key={name} divider>
                        <ListItemText
                            primary={<Link href={url} color="inherit" target="_blank" rel="noreferrer">{name}</Link>}
                            secondary={`${license ?? 'Unknown license'}, version ${version}`}
                        />
                    </ListItem>
                ))}
            </List>
        </Page>
    );
}
