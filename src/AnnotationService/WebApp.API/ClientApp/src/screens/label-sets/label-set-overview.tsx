import {IconButton} from '@mui/material';
import {MdDelete, MdOutlineLoyalty} from 'react-icons/md';
import {useReportErrors} from '../../components/error-toast';
import {Item, ItemList} from '../../components/item-list';
import {Overview} from '../../components/overview';
import {useDeleteLabelSetMutation, useGetLabelSetsQuery} from '../../services/api';

export function LabelSetOverview() {
    const labelSets = useGetLabelSetsQuery();
    const [deleteLabelSet] = useDeleteLabelSetMutation();
    const reportErrors = useReportErrors();

    return (
        <Overview
            query={labelSets}
            addLabel="Add Label Set"
            addPath="/add-label-set"
            emptyText="Looks like you don't have any label sets yet. Start by adding a new one..."
        >
            {items => (
                <ItemList title="Label Sets">
                    {items.map(({id, name, description, isPublic, isOwner}) => (
                        <Item
                            key={id}
                            icon={<MdOutlineLoyalty/>}
                            primary={name}
                            secondary={description}
                            action={
                                <IconButton
                                    edge="end"
                                    aria-label={`Delete ${name}`}
                                    disabled={isPublic || !isOwner}
                                    onClick={() => reportErrors(deleteLabelSet(id).unwrap())}
                                >
                                    <MdDelete/>
                                </IconButton>
                            }
                        />
                    ))}
                </ItemList>
            )}
        </Overview>
    );
}
