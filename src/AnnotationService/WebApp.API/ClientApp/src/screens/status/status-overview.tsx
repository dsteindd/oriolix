import {CheckCircle, Error, Warning} from '@mui/icons-material';
import {Item, ItemList} from '../../components/item-list';
import {QueryResult} from '../../components/query-result';
import type {HealthStatus} from '../../models/status';
import {useGetStatusQuery} from '../../services/api';

const pollingInterval = 30_000;

const states: Record<HealthStatus, {icon: React.ReactNode; text: string}> = {
    Healthy: {icon: <CheckCircle/>, text: 'Working'},
    Degraded: {icon: <Warning/>, text: 'Needs attention'},
    Unhealthy: {icon: <Error/>, text: 'Not working'}
};

export function StatusOverview() {
    const status = useGetStatusQuery(undefined, {pollingInterval, skipPollingIfUnfocused: true});

    return (
        <QueryResult query={status}>
            {({checkedOn, services}) => (
                <ItemList title={`System Status at ${new Date(checkedOn).toLocaleTimeString()}`}>
                    {services.map(({name, status, description}) => (
                        <Item
                            key={name}
                            icon={states[status].icon}
                            primary={name}
                            secondary={[states[status].text, description].filter(Boolean).join(': ')}
                        />
                    ))}
                </ItemList>
            )}
        </QueryResult>
    );
}
