import {Science} from '@mui/icons-material';
import {Box, IconButton, LinearProgress, MenuItem, TextField, Tooltip, Typography} from '@mui/material';
import {skipToken} from '@reduxjs/toolkit/query';
import {memo, useState} from 'react';
import {useReportErrors} from '../../components/error-toast';
import {SelectableList} from '../../components/selectable-list';
import type {Classification} from '../../models/network';
import {api, useClassifyFileMutation, useGetNetworksQuery, useGetReportQuery} from '../../services/api';
import {frequencyAxisWidth} from './axes';
import {formatTime} from './axis';
import type {Viewport} from './viewport';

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
    confidence == null ? label : `${label} (${(100 * confidence).toFixed(0)}%)`;

// From 0.3 for the least confident result that is shown up to 1.
const opacityOf = ({confidence}: Classification) =>
    confidence == null ? 1 : 0.3 + 0.7 * (confidence - minConfidence) / (1 - minConfidence);

type ClassificationLaneProps = {
    classifications: Classification[];
    viewport: Viewport;
    selectedId?: string;
    onSelect: (classification: Classification) => void;
};

/** What the network heard, directly above the section of the spectrogram where it heard it. */
export const ClassificationLane = memo(function ClassificationLane({
    classifications, viewport: {minT, maxT}, selectedId, onSelect
}: ClassificationLaneProps) {
    const percent = (time: number) => `${time / (maxT - minT) * 100}%`;

    return (
        <Box sx={{display: 'flex', alignItems: 'center', fontSize: 11, color: 'text.secondary'}}>
            <Box sx={{width: frequencyAxisWidth, flex: 'none', pr: 1.25, textAlign: 'right'}}>Classifier</Box>
            <Box sx={{position: 'relative', flex: 1, height: 22, ml: '2px', overflow: 'hidden'}}>
                {classifications
                    .filter(({fromTime, toTime}) => toTime > minT && fromTime < maxT)
                    .map(classification => (
                        <Box
                            key={classification.id}
                            title={describe(classification)}
                            onClick={() => onSelect(classification)}
                            sx={{
                                position: 'absolute', top: 1, bottom: 1, px: 0.5, borderRadius: 0.75, minWidth: 3,
                                bgcolor: '#3d6fd8', color: '#fff', lineHeight: '20px', whiteSpace: 'nowrap',
                                overflow: 'hidden', cursor: 'pointer',
                                outline: classification.id === selectedId ? '2px solid #fff' : undefined,
                                outlineOffset: -2
                            }}
                            style={{
                                left: percent(classification.fromTime - minT),
                                width: percent(classification.toTime - classification.fromTime),
                                opacity: opacityOf(classification)
                            }}
                        >
                            {classification.label}
                        </Box>
                    ))}
            </Box>
        </Box>
    );
});

type ClassificationPanelProps = {
    classifications: Classification[];
    isRunning: boolean;
    onClassify: (networkId: string) => Promise<unknown>;
    selectedId?: string;
    onSelect: (classification: Classification) => void;
};

export function ClassificationPanel({
    classifications, isRunning, onClassify, selectedId, onSelect
}: ClassificationPanelProps) {
    const {data: networks = []} = useGetNetworksQuery();
    const [networkId, setNetworkId] = useState('');
    const reportErrors = useReportErrors();

    return (
        <>
            <Box sx={{display: 'flex', alignItems: 'center', gap: 1, p: 1.5}}>
                <TextField
                    select
                    fullWidth
                    size="small"
                    label="Network"
                    value={networkId}
                    onChange={event => setNetworkId(event.target.value)}
                >
                    {networks.map(({id, name}) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
                </TextField>
                <Tooltip title="Classify this recording">
                    <span>
                        <IconButton
                            aria-label="Classify"
                            disabled={isRunning || !networkId}
                            onClick={() => reportErrors(onClassify(networkId))}
                        >
                            <Science/>
                        </IconButton>
                    </span>
                </Tooltip>
            </Box>
            {isRunning && <LinearProgress aria-label="Classifying"/>}
            <Box sx={{flex: 1, minHeight: 160, px: 0.5}}>
                <SelectableList
                    label="Classifications"
                    items={classifications}
                    rowHeight={48}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    renderItem={classification => (
                        <Box sx={{minWidth: 0}}>
                            <Typography variant="body2" noWrap>{describe(classification)}</Typography>
                            <Typography variant="caption" component="div" color="text.secondary">
                                {formatTime(classification.fromTime)} – {formatTime(classification.toTime)}
                            </Typography>
                        </Box>
                    )}
                />
            </Box>
        </>
    );
}
