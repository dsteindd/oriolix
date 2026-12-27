import {Box} from '@mui/material';
import {useMemo, useRef, useState} from 'react';
import {useParams} from 'react-router';
import {useReportErrors} from '../../components/error-toast';
import {QueryResult} from '../../components/query-result';
import {type Hotkeys, useHotkeys} from '../../hooks/use-hotkeys';
import type {Annotation} from '../../models/annotation';
import type {AudioFile} from '../../models/audio-file';
import type {Label} from '../../models/label-set';
import {
    useAddAnnotationMutation, useDeleteAnnotationMutation, useGetAnnotationsQuery, useGetFileQuery,
    useGetProjectLabelsQuery
} from '../../services/api';
import {downloads} from '../../services/urls';
import {colors, features} from '../../settings';
import {AnnotationTable} from './annotation-table';
import {ClassificationTable, isConfident, toTick, useClassification} from './classification';
import {cssFilter, defaultImageSettings, ThresholdFilter} from './image-filter';
import {LabelSelect} from './label-select';
import {ModeMenu} from './mode-menu';
import {type Mode, modeEntries, modes} from './modes';
import {PlayButton} from './play-button';
import {Spectrogram} from './spectrogram';
import {type Tick, TimeLine} from './time-line';
import {Toolbar} from './toolbar';
import {UsageInfo} from './usage-info';
import {type Bounds, initialViewport, type Range, timeRange, type Viewport, widen} from './viewport';

const noAnnotations: Annotation[] = [];

export default function AnnotationScreen() {
    const {projectId, fileId} = useParams() as {projectId: string; fileId: string};
    const {currentData, error} = useGetFileQuery({projectId, fileId});

    return (
        <QueryResult query={{data: currentData, error}}>
            {file => (
                <>
                    <h1>{file.name}</h1>
                    {file.status === 'Ready' && file.duration && file.sampleRate ? (
                        <AnnotationEditor
                            key={file.id}
                            file={file}
                            duration={file.duration}
                            maxFrequency={file.sampleRate / 2}
                        />
                    ) : (
                        <p>
                            {file.status === 'Failed'
                                ? 'This file could not be processed.'
                                : 'This file is still being processed.'}
                        </p>
                    )}
                </>
            )}
        </QueryResult>
    );
}

type AnnotationEditorProps = Bounds & {file: AudioFile};
type Selection = {type: 'annotation' | 'classification'; id: string; range: Range};

function AnnotationEditor({file, duration, maxFrequency}: AnnotationEditorProps) {
    const fileId = file.id;
    const bounds = useMemo(() => ({duration, maxFrequency}), [duration, maxFrequency]);
    const [viewport, setViewport] = useState(() => initialViewport(bounds));
    const [imageSettings, setImageSettings] = useState(defaultImageSettings);
    const playbackBar = useRef<HTMLDivElement>(null);
    const reportErrors = useReportErrors();

    const {data: labels} = useGetProjectLabelsQuery(file.projectId);
    const [primaryLabel, setPrimaryLabel] = useState<Label>();
    const [secondaryLabel, setSecondaryLabel] = useState<Label>();

    const [requestedMode, setMode] = useState<Mode>('navigate');
    const canDraw = primaryLabel !== undefined;
    const mode = modes[requestedMode].tool && !canDraw ? 'navigate' : requestedMode;

    const [showAll, setShowAll] = useState(true);
    const {data: allAnnotations = noAnnotations} = useGetAnnotationsQuery({projectId: file.projectId, fileId});
    const annotations = useMemo(
        () => (showAll ? allAnnotations : allAnnotations.filter(annotation => annotation.isOwned)),
        [allAnnotations, showAll]
    );
    const [addAnnotation] = useAddAnnotationMutation();
    const [deleteAnnotation] = useDeleteAnnotationMutation();
    const remove = ({id}: Annotation) => void reportErrors(deleteAnnotation({fileId, id}).unwrap());
    const lastOwn = allAnnotations.findLast(annotation => annotation.isOwned);

    const {classify, isRunning, classifications: allClassifications} = useClassification(fileId);
    const classifications = useMemo(() => allClassifications.filter(isConfident), [allClassifications]);

    const [selection, setSelection] = useState<Selection>();
    const [follow, setFollow] = useState<Selection['type']>();
    const showRange = ({min, max}: Range) => setViewport({minT: min, maxT: max, minF: 0, maxF: maxFrequency});
    const select = (newSelection: Selection) => {
        setSelection(newSelection);
        if (follow === newSelection.type) showRange(widen(newSelection.range, 2, duration));
    };
    const tableProps = (type: Selection['type']) => ({
        selectedId: selection?.type === type ? selection.id : undefined,
        follow: follow === type,
        onFollowChange: (isFollowing: boolean) => {
            setFollow(isFollowing ? type : undefined);
            if (isFollowing && selection?.type === type) showRange(widen(selection.range, 2, duration));
        }
    });

    const ticks = useMemo<Tick[]>(
        () => [
            ...annotations.map(({id, points, primaryLabel, annotatorFullName}) => ({
                id,
                ...timeRange(points),
                tooltip: `${primaryLabel.name} (annotated by ${annotatorFullName})`,
                color: colors.ownAnnotation
            })),
            ...classifications.map(toTick)
        ],
        [annotations, classifications]
    );

    const setTime = ({min, max}: Range) => setViewport(current => ({...current, minT: min, maxT: max}));

    const hotkeys: Hotkeys = {'ctrl+z': lastOwn && (() => remove(lastOwn))};
    for (const [name, {hotkey, tool}] of modeEntries) {
        if (!tool || canDraw) hotkeys[hotkey] = () => setMode(name);
    }
    useHotkeys(hotkeys);

    return (
        <>
            <ModeMenu canDraw={canDraw} onModeChange={setMode} onRevert={lastOwn && (() => remove(lastOwn))}>
                <Toolbar
                    mode={mode}
                    onReset={() => setViewport(initialViewport(bounds))}
                    imageSettings={imageSettings}
                    onImageSettingsChange={setImageSettings}
                    playButton={
                        <PlayButton
                            src={downloads.audio(fileId)}
                            from={viewport.minT}
                            to={viewport.maxT}
                            barRef={playbackBar}
                        />
                    }
                    labelSelects={
                        <>
                            <LabelSelect
                                title="Primary Label"
                                labels={labels?.primary ?? []}
                                value={primaryLabel}
                                onChange={setPrimaryLabel}
                            />
                            {!!labels?.secondary?.length && (
                                <LabelSelect
                                    title="Secondary Label"
                                    labels={labels.secondary}
                                    value={secondaryLabel}
                                    onChange={setSecondaryLabel}
                                />
                            )}
                        </>
                    }
                />
                <ThresholdFilter threshold={imageSettings.threshold}/>
                <Spectrogram
                    fileId={fileId}
                    bounds={bounds}
                    viewport={viewport}
                    onViewportChange={setViewport}
                    annotations={annotations}
                    mode={mode}
                    onDraw={points => reportErrors(
                        addAnnotation({
                            fileId,
                            points,
                            primaryLabelId: primaryLabel!.id,
                            secondaryLabelId: secondaryLabel?.id
                        }).unwrap()
                    )}
                    onDelete={remove}
                    imageFilter={cssFilter(imageSettings)}
                    lineColor={imageSettings.isInverted ? '#000' : '#fff'}
                    playbackBarRef={playbackBar}
                />
                <Box sx={{mr: '98px'}}>
                    <TimeLine ticks={ticks} start={viewport.minT} end={viewport.maxT} maxTickWidth={2}/>
                    <TimeLine
                        ticks={ticks}
                        start={0}
                        end={duration}
                        maxTickWidth={0.5}
                        onTickClick={({min, max}) => setTime(widen({min, max}, 5, duration))}
                        frame={{min: viewport.minT, max: viewport.maxT}}
                        onFrameMove={start => setTime(frameAt(start, viewport, duration))}
                    />
                </Box>
            </ModeMenu>
            <Box sx={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2}}>
                <AnnotationTable
                    {...tableProps('annotation')}
                    fileId={fileId}
                    annotations={annotations}
                    onSelect={({id, points}) => select({type: 'annotation', id, range: timeRange(points)})}
                    showAll={showAll}
                    onShowAllChange={setShowAll}
                />
                {features.classification && (
                    <ClassificationTable
                        {...tableProps('classification')}
                        classifications={classifications}
                        isRunning={isRunning}
                        onClassify={classify}
                        onSelect={({id, fromTime, toTime}) =>
                            select({type: 'classification', id, range: {min: fromTime, max: toTime}})}
                    />
                )}
            </Box>
            <UsageInfo/>
        </>
    );
}

function frameAt(start: number, {minT, maxT}: Viewport, duration: number): Range {
    return widen({min: start, max: start + maxT - minT}, 0, duration);
}
