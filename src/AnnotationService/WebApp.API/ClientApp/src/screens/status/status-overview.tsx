import {CheckCircle, Error, Warning} from '@mui/icons-material';
import {Typography} from '@mui/material';
import {Item, ItemList} from '../../components/item-list';
import {Page} from '../../components/page';
import {QueryResult} from '../../components/query-result';
import type {HealthStatus} from '../../models/status';
import {useGetStatusQuery} from '../../services/api';

const pollingInterval = 30_000;

const states: Record<HealthStatus, {icon: React.ReactNode; text: string}> = {
    Healthy: {icon: <CheckCircle color="success"/>, text: 'Working'},
    Degraded: {icon: <Warning color="warning"/>, text: 'Needs attention'},
    Unhealthy: {icon: <Error color="error"/>, text: 'Not working'}
};

export function StatusOverview() {
    const status = useGetStatusQuery(undefined, {pollingInterval, skipPollingIfUnfocused: true});

    return (
        <Page title="System Status">
            <QueryResult query={status}>
                {({checkedOn, services}) => (
                    <>
                        <Typography variant="body2" color="textSecondary" sx={{mb: 1}}>
                            Checked at {new Date(checkedOn).toLocaleTimeString()}
                        </Typography>
                        <ItemList>
                            {services.map(({name, status, description}) => (
                                <Item
                                    key={name}
                                    icon={states[status].icon}
                                    primary={name}
                                    secondary={[states[status].text, description].filter(Boolean).join(': ')}
                                />
                            ))}
                        </ItemList>
                    </>
                )}
            </QueryResult>
        </Page>
    );
}
