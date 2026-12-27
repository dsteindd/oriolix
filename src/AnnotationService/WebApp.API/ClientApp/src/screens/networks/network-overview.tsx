import {useState} from 'react';
import {MdDelete, MdEdit, MdOutlineLoyalty} from 'react-icons/md';
import {useNavigate} from 'react-router';
import {ConfirmDeletion} from '../../components/confirm-deletion';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemList, ItemMenu} from '../../components/item-list';
import {Overview} from '../../components/overview';
import type {Network} from '../../models/network';
import {useDeleteNetworkMutation, useGetNetworksQuery} from '../../services/api';

export function NetworkOverview() {
    const networks = useGetNetworksQuery();

    return (
        <Overview
            query={networks}
            addLabel="Add Network Model"
            addPath="/networks/add"
            emptyText="Looks like you don't have any usable network models yet. Start by adding a new one..."
        >
            {items => (
                <ItemList title="Networks">
                    {items.map(network => <NetworkItem key={network.id} network={network}/>)}
                </ItemList>
            )}
        </Overview>
    );
}

function NetworkItem({network}: {network: Network}) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteNetwork] = useDeleteNetworkMutation();
    const reportErrors = useReportErrors();
    const navigate = useNavigate();
    const edit = () => navigate(`/networks/${network.id}/edit`);

    return (
        <>
            <Item
                icon={<MdOutlineLoyalty/>}
                primary={network.name}
                secondary={`Classifier with ${network.numberOfLabels} labels`}
                onClick={network.isOwner ? edit : undefined}
                action={
                    <ItemMenu
                        label={`Actions for ${network.name}`}
                        disabled={!network.isOwner}
                        entries={[
                            {label: 'Edit', icon: <MdEdit/>, onClick: edit},
                            {label: 'Delete', icon: <MdDelete/>, onClick: () => setIsDeleting(true)}
                        ]}
                    />
                }
            />
            {isDeleting && (
                <ConfirmDeletion
                    kind="network"
                    name={network.name}
                    onConfirm={() => reportErrors(deleteNetwork(network.id).unwrap())}
                    onClose={() => setIsDeleting(false)}
                />
            )}
        </>
    );
}
