import {IconButton} from '@mui/material';
import {MdDelete, MdOutlineLoyalty} from 'react-icons/md';
import {useReportErrors} from '../../components/error-toast';
import {Item} from '../../components/item-list';
import {type Listing} from '../../components/listing';
import {Overview} from '../../components/overview';
import type {LabelSet} from '../../models/label-set';
import {useDeleteLabelSetMutation, useGetLabelSetsQuery} from '../../services/api';

const listing: Listing<LabelSet> = {
    textOf: ({name, description}) => [name, description].join(' '),
    sortings: {
        name: {label: 'Name'},
        owner: {label: 'Owned first', compare: (a, b) => Number(b.isOwner) - Number(a.isOwner)}
    }
};

export function LabelSetOverview() {
    const labelSets = useGetLabelSetsQuery();
    const [deleteLabelSet] = useDeleteLabelSetMutation();
    const reportErrors = useReportErrors();

    return (
        <Overview
            title="Label Sets"
            query={labelSets}
            listing={listing}
            addLabel="Add Label Set"
            addPath="/add-label-set"
            emptyText="A label set holds the names that you give to sounds, such as species. Start by adding one."
            renderItem={({id, name, description, isPublic, isOwner}) => (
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
            )}
        />
    );
}
