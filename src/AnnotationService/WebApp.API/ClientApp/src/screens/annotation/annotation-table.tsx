import {FormControlLabel, Rating, Switch} from '@mui/material';
import {GiHummingbird} from 'react-icons/gi';
import {useReportErrors} from '../../components/error-toast';
import {type Column, SelectableTable} from '../../components/selectable-table';
import type {Annotation} from '../../models/annotation';
import {useChangeConfidenceMutation} from '../../services/api';
import {timeRange} from './viewport';

type AnnotationTableProps = {
    fileId: string;
    annotations: Annotation[];
    selectedId?: string;
    onSelect: (annotation: Annotation) => void;
    follow: boolean;
    onFollowChange: (follow: boolean) => void;
    showAll: boolean;
    onShowAllChange: (showAll: boolean) => void;
};

export function AnnotationTable({fileId, annotations, showAll, onShowAllChange, ...table}: AnnotationTableProps) {
    const [changeConfidence] = useChangeConfidenceMutation();
    const reportErrors = useReportErrors();

    const columns: Column<Annotation>[] = [
        {
            header: 'Time',
            render: ({points}) => {
                const {min, max} = timeRange(points);
                return `${min.toFixed(2)}s - ${max.toFixed(2)}s`;
            }
        },
        {header: 'Label', render: ({primaryLabel}) => primaryLabel.name},
        {
            header: 'Confidence',
            render: ({id, confidence, isOwned}) => (
                <Rating
                    name={`confidence-${id}`}
                    value={confidence}
                    disabled={!isOwned}
                    icon={<GiHummingbird color="#000" fontSize="inherit"/>}
                    emptyIcon={<GiHummingbird color="#ddd" fontSize="inherit"/>}
                    onChange={(_, value) => {
                        if (value) void reportErrors(changeConfidence({fileId, id, confidence: value}).unwrap());
                    }}
                />
            )
        }
    ];

    return (
        <SelectableTable
            {...table}
            title="Your Annotations"
            items={annotations}
            columns={columns}
            toolbar={
                <FormControlLabel
                    label={showAll ? 'All' : 'Own'}
                    control={
                        <Switch checked={showAll} onChange={event => onShowAllChange(event.target.checked)}/>
                    }
                />
            }
        />
    );
}
