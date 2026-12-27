import {IconButton, LinearProgress} from '@mui/material';
import {skipToken} from '@reduxjs/toolkit/query';
import {useState} from 'react';
import {Form} from 'react-bootstrap';
import {AiFillExperiment} from 'react-icons/ai';
import {useReportErrors} from '../../components/error-toast';
import {SelectableTable} from '../../components/selectable-table';
import type {Classification} from '../../models/network';
import {api, useClassifyFileMutation, useGetNetworksQuery, useGetReportQuery} from '../../services/api';
import {colors} from '../../settings';
import type {Tick} from './time-line';

const minConfidence = 0.5;
const pollingInterval = 2000;
const noClassifications: Classification[] = [];

/** Starts the classification of a file and waits for its result. */
export function useClassification(fileId: string) {
    const [classifyFile, {data: started, isLoading}] = useClassifyFileMutation();
    const reportId = started?.id ?? skipToken;

    const {isPending} = api.endpoints.getReport.useQueryState(reportId, {
        selectFromResult: ({data}) => ({isPending: started !== undefined && data?.status !== 'Done'})
    });
    const {data: report} = useGetReportQuery(reportId, {pollingInterval: isPending ? pollingInterval : 0});

    return {
        isRunning: isLoading || isPending,
        classifications: report?.classifications ?? noClassifications,
        classify: (networkModelId: string) => classifyFile({fileId, networkModelId}).unwrap()
    };
}

/** Results without a confidence come from networks that only tell the best label. */
export const isConfident = ({confidence}: Classification) => confidence == null || confidence >= minConfidence;

const describe = ({label, confidence}: Classification) =>
    confidence == null ? label : `${label} (${(100 * confidence).toFixed(2)}%)`;

export function toTick(classification: Classification): Tick {
    const {id, fromTime, toTime, confidence} = classification;
    return {
        id,
        min: fromTime,
        max: toTime,
        tooltip: `Classifier: ${describe(classification)}`,
        color: colors.classification,
        // From 0.2 for the least confident result that is shown up to 1.
        opacity: confidence == null ? 1 : 0.2 + 0.8 * (confidence - minConfidence) / (1 - minConfidence)
    };
}

type ClassificationTableProps = {
    classifications: Classification[];
    isRunning: boolean;
    onClassify: (networkId: string) => Promise<unknown>;
    selectedId?: string;
    onSelect: (classification: Classification) => void;
    follow: boolean;
    onFollowChange: (follow: boolean) => void;
};

export function ClassificationTable({classifications, isRunning, onClassify, ...table}: ClassificationTableProps) {
    const {data: networks = []} = useGetNetworksQuery();
    const [networkId, setNetworkId] = useState('');
    const reportErrors = useReportErrors();

    return (
        <SelectableTable
            {...table}
            title="Classifier"
            items={classifications}
            columns={[
                {
                    header: 'Time',
                    render: ({fromTime, toTime}) => `${fromTime.toFixed(2)}s - ${toTime.toFixed(2)}s`
                },
                {header: 'Label', render: describe}
            ]}
            toolbar={
                <>
                    <Form.Select
                        className="mx-1"
                        aria-label="Model"
                        value={networkId}
                        onChange={event => setNetworkId(event.target.value)}
                    >
                        <option value="">Select a Model</option>
                        {networks.map(({id, name}) => <option key={id} value={id}>{name}</option>)}
                    </Form.Select>
                    <IconButton
                        aria-label="Classify"
                        disabled={isRunning || !networkId}
                        onClick={() => reportErrors(onClassify(networkId))}
                    >
                        <AiFillExperiment/>
                        {isRunning && (
                            <LinearProgress
                                aria-label="Classifying"
                                sx={{position: 'absolute', bottom: 0, width: '100%'}}
                            />
                        )}
                    </IconButton>
                </>
            }
        />
    );
}
