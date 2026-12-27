import {Box, Container, Tab, Tabs, Typography} from '@mui/material';
import {useCallback, useMemo, useRef, useState} from 'react';
import {useParams} from 'react-router';
import {QueryResult} from '../../components/query-result';
import {type Hotkeys, useHotkeys} from '../../hooks/use-hotkeys';
import {useStoredState} from '../../hooks/use-stored-state';
import type {Annotation} from '../../models/annotation';
import type {AudioFile} from '../../models/audio-file';
import type {Label} from '../../models/label-set';
import type {Classification} from '../../models/network';
import {useGetFileQuery, useGetProjectLabelsQuery} from '../../services/api';
import {downloads} from '../../services/urls';
import {features} from '../../settings';
import {AnnotationDetails, AnnotationPanel} from './annotation-panel';
import {ClassificationLane, ClassificationPanel, isConfident, useClassification} from './classification';
import {ColorFilter, colorFilter, type ColorMapName, colorMaps, type Levels} from './color-map';
import {ColorsMenu} from './colors-menu';
import {ControlBar} from './control-bar';
import {HelpDialog} from './help-dialog';
import {labelColor} from './label-color';
import {LabelSelect} from './label-select';
import {Overview} from './overview';
import {Spectrogram} from './spectrogram';
import {ToolRail} from './tool-rail';
import {type Tool, toolEntries, tools} from './tools';
import {useAnnotations, useLabelIndex} from './use-annotations';
import {useNeighbours} from './use-neighbours';
import {usePlayer} from './use-player';
import {
    type Axes, type Bounds, initialViewport, type Range, reveal, startAt, timeRange, widen, zoom
} from './viewport';

const zoomStep = 1.5;
const allLevels: Levels = [0, 255];
/** How much of the last section stays visible when the spectrogram follows the sound. */
const pageOverlap = 0.05;

/** What stays the same when the next recording is opened. */
type Preferences = {
    tool: Tool;
    levels: Levels;
    primaryLabel?: Label;
    secondaryLabel?: Label;
};

export default function AnnotationScreen() {
    const {projectId, fileId} = useParams() as {projectId: string; fileId: string};
    const {currentData, error} = useGetFileQuery({projectId, fileId});
    const [preferences, setPreferences] = useState<Preferences>({tool: 'select', levels: allLevels});
    const isReady = currentData?.status === 'Ready' && currentData.duration && currentData.sampleRate;

    if (isReady) {
        return (
            <Workspace
                key={currentData.id}
                file={currentData}
                duration={currentData.duration!}
                maxFrequency={currentData.sampleRate! / 2}
                preferences={preferences}
                onPreferencesChange={changed => setPreferences(current => ({...current, ...changed}))}
            />
        );
    }
    return (
        <Container maxWidth="md" sx={{py: 3}}>
            <QueryResult query={{data: currentData, error}}>
                {file => (
                    <>
                        <Typography variant="h1" sx={{mb: 2}}>{file.name}</Typography>
                        <p>
                            {file.status === 'Failed'
                                ? 'This file could not be processed.'
                                : 'This file is still being processed.'}
                        </p>
                    </>
                )}
            </QueryResult>
        </Container>
    );
}

type WorkspaceProps = Bounds & {
    file: AudioFile;
    preferences: Preferences;
    onPreferencesChange: (changed: Partial<Preferences>) => void;
};

function Workspace({file, duration, maxFrequency, preferences, onPreferencesChange}: WorkspaceProps) {
    const {tool, levels, primaryLabel, secondaryLabel} = preferences;
    const {id: fileId, projectId} = file;
    const bounds = useMemo(() => ({duration, maxFrequency}), [duration, maxFrequency]);
    const [viewport, setViewport] = useState(() => initialViewport(bounds));
    const [colorMap, setColorMap] = useStoredState<ColorMapName>(
        'spectrogram-colors', 'oriole', value => Object.hasOwn(colorMaps, value));

    const audio = useRef<HTMLAudioElement>(null);
    const playbackBar = useRef<HTMLDivElement>(null);
    const player = usePlayer({
        audioRef: audio,
        barRef: playbackBar,
        from: viewport.minT,
        to: viewport.maxT,
        onTurnPage: time => setViewport(current =>
            startAt(current, time - pageOverlap * (current.maxT - current.minT), bounds))
    });
    const {listPath, place, previous, next} = useNeighbours(file);

    const {data: labels} = useGetProjectLabelsQuery(projectId);
    const labelIndex = useLabelIndex(labels);
    const colorOf = useCallback((name: string) => labelColor(labelIndex.get(name) ?? -1), [labelIndex]);
    const labelInput = useRef<HTMLInputElement>(null);

    const isLabelMissing = tool !== 'select' && !primaryLabel;
    const chooseTool = (newTool: Tool) => {
        onPreferencesChange({tool: newTool});
        if (newTool !== 'select' && !primaryLabel) labelInput.current?.focus();
    };

    const {annotations: allAnnotations, add, edit, remove, undo} = useAnnotations({projectId, fileId}, labels);
    const [showAll, setShowAll] = useState(true);
    const annotations = useMemo(
        () => (showAll ? allAnnotations : allAnnotations.filter(({isOwned}) => isOwned)),
        [allAnnotations, showAll]
    );
    const inOrder = useMemo(
        () => annotations
            .map(annotation => ({annotation, start: timeRange(annotation.points).min}))
            .sort((a, b) => a.start - b.start)
            .map(({annotation}) => annotation),
        [annotations]
    );

    const {classify, isRunning, classifications: allClassifications} = useClassification(fileId);
    const classifications = useMemo(() => allClassifications.filter(isConfident), [allClassifications]);

    const [selectedId, setSelectedId] = useState<string>();
    const selected = annotations.find(({id}) => id === selectedId);
    const show = (range: Range) => setViewport(current => reveal(current, range, bounds));
    const select = (annotation: Annotation) => {
        setSelectedId(annotation.id);
        show(timeRange(annotation.points));
    };
    const selectClassification = ({id, fromTime, toTime}: Classification) => {
        setSelectedId(id);
        show({min: fromTime, max: toTime});
    };
    const step = (direction: 1 | -1) => {
        const index = inOrder.findIndex(({id}) => id === selectedId);
        // Without a selection it starts with what is visible.
        const annotation = index >= 0
            ? inOrder[index + direction]
            : inOrder.find(({points}) => timeRange(points).max > viewport.minT);
        if (annotation) select(annotation);
    };

    const zoomBy = (axes: Axes, direction: 1 | -1) => setViewport(current =>
        zoom(current, zoomStep ** -direction, {x: 0.5, y: 0.5}, axes, bounds));
    const reset = () => setViewport(initialViewport(bounds));
    const zoomTo = ({points}: Annotation) => {
        const range = timeRange(points);
        const {min, max} = widen(range, 3 * (range.max - range.min), duration);
        setViewport(current => zoom({...current, minT: min, maxT: max}, 1, {x: 0.5, y: 0.5}, 'time', bounds));
    };

    const removeSelected = selected?.isOwned ? () => void remove(selected) : undefined;
    const hotkeys: Hotkeys = {
        'ctrl+z': undo,
        Delete: removeSelected,
        Backspace: removeSelected,
        ' ': player.toggle,
        e: selected && (() => player.playPart(timeRange(selected.points))),
        n: next?.open,
        b: previous?.open,
        ArrowLeft: () => player.step(-1),
        ArrowRight: () => player.step(1),
        '+': () => zoomBy('time', 1),
        '-': () => zoomBy('time', -1),
        '0': reset,
        ',': () => step(-1),
        '.': () => step(1)
    };
    for (const [name, {hotkey}] of toolEntries) hotkeys[hotkey] = () => chooseTool(name);
    useHotkeys(hotkeys);

    const [tab, setTab] = useState<'annotations' | 'classifier'>('annotations');

    return (
        <Box
            sx={{
                flex: 1, minHeight: 540, display: 'flex', flexDirection: 'column', gap: 1.5, p: 1.5,
                overflowX: 'clip'
            }}
        >
            <audio ref={audio} src={downloads.audio(fileId)} preload="metadata"/>
            <ControlBar
                title={file.name}
                backTo={listPath}
                place={place}
                previous={previous}
                next={next}
                isPlaying={player.isPlaying}
                onPlay={player.toggle}
                onZoom={zoomBy}
                onReset={reset}
                labels={
                    <>
                        <LabelSelect
                            title={isLabelMissing ? 'Choose a label first' : 'Label for new annotations'}
                            labels={labels?.primary ?? []}
                            value={primaryLabel}
                            onChange={label => onPreferencesChange({primaryLabel: label})}
                            colorOf={colorOf}
                            inputRef={labelInput}
                            isMissing={isLabelMissing}
                        />
                        {!!labels?.secondary?.length && (
                            <LabelSelect
                                title="Secondary label"
                                labels={labels.secondary}
                                value={secondaryLabel}
                                onChange={label => onPreferencesChange({secondaryLabel: label})}
                            />
                        )}
                    </>
                }
                menus={
                    <>
                        <ColorsMenu
                            value={{name: colorMap, levels}}
                            onChange={colors => {
                                setColorMap(colors.name);
                                onPreferencesChange({levels: colors.levels});
                            }}
                        />
                        <HelpDialog/>
                    </>
                }
            />
            <ColorFilter name={colorMap} levels={levels}/>
            <Box
                sx={{
                    flex: 1,
                    minHeight: 0,
                    display: 'grid',
                    gap: 1.5,
                    gridTemplateColumns: {xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) 300px'},
                    gridTemplateRows: {md: 'minmax(0, 1fr)'}
                }}
            >
                <ToolRail tool={tool} onToolChange={chooseTool} onUndo={undo}/>
                <Box sx={{display: 'flex', flexDirection: 'column', gap: 1, minHeight: {xs: 420, md: 0}}}>
                    {classifications.length > 0 && (
                        <ClassificationLane
                            classifications={classifications}
                            viewport={viewport}
                            selectedId={selectedId}
                            onSelect={selectClassification}
                        />
                    )}
                    <Spectrogram
                        fileId={fileId}
                        bounds={bounds}
                        viewport={viewport}
                        onViewportChange={setViewport}
                        annotations={annotations}
                        colorOf={colorOf}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        tool={tool}
                        drawingColor={primaryLabel && colorOf(primaryLabel.name)}
                        onLabelMissing={() => labelInput.current?.focus()}
                        onDraw={points => add({points, primaryLabel: primaryLabel!, secondaryLabel})}
                        onEdit={(annotation, points) => void edit(annotation, {points})}
                        onSeek={player.seek}
                        imageFilter={colorFilter}
                        playbackBarRef={playbackBar}
                    />
                    <Overview
                        annotations={annotations}
                        colorOf={colorOf}
                        bounds={bounds}
                        visible={{min: viewport.minT, max: viewport.maxT}}
                        onMove={start => setViewport(current => startAt(current, start, bounds))}
                    />
                    <Box sx={{fontSize: 12, color: isLabelMissing ? 'error.main' : 'text.secondary', pl: '62px'}}>
                        {isLabelMissing ? 'Choose a label first. ' : ''}{tools[tool].hint}
                        <Box component="span" sx={{'@media (pointer: coarse)': {display: 'none'}}}>
                            {' '}Ctrl + scroll zooms, Shift + scroll moves.
                        </Box>
                        <Box component="span" sx={{display: 'none', '@media (pointer: coarse)': {display: 'inline'}}}>
                            {' '}Two fingers move and zoom.
                        </Box>
                    </Box>
                </Box>
                <Box
                    component="aside"
                    sx={{
                        display: 'flex', flexDirection: 'column', minHeight: 0, height: {xs: 520, md: 'auto'},
                        bgcolor: 'background.paper', borderRadius: 2, overflow: 'hidden'
                    }}
                >
                    {features.classification && (
                        <Tabs
                            value={tab}
                            onChange={(_, value) => setTab(value)}
                            variant="fullWidth"
                            sx={{borderBottom: 1, borderColor: 'divider', flex: 'none'}}
                        >
                            <Tab value="annotations" label="Annotations" sx={{textTransform: 'none'}}/>
                            <Tab value="classifier" label="Classifier" sx={{textTransform: 'none'}}/>
                        </Tabs>
                    )}
                    {selected && (
                        <AnnotationDetails
                            key={selected.id}
                            annotation={selected}
                            labels={labels}
                            colorOf={colorOf}
                            onChange={change => void edit(selected, change)}
                            onDelete={() => void remove(selected)}
                            onZoom={() => zoomTo(selected)}
                            onPlay={() => player.playPart(timeRange(selected.points))}
                        />
                    )}
                    {tab === 'annotations' ? (
                        <AnnotationPanel
                            annotations={inOrder}
                            colorOf={colorOf}
                            selectedId={selectedId}
                            onSelect={select}
                            showAll={showAll}
                            onShowAllChange={setShowAll}
                        />
                    ) : (
                        <ClassificationPanel
                            classifications={classifications}
                            isRunning={isRunning}
                            onClassify={classify}
                            selectedId={selectedId}
                            onSelect={selectClassification}
                        />
                    )}
                </Box>
            </Box>
        </Box>
    );
}
