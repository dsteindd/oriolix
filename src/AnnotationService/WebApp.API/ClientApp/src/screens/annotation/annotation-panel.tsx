import {CenterFocusStrong, DeleteOutlined, PlayArrow} from '@mui/icons-material';
import {Box, IconButton, Rating, ToggleButton, ToggleButtonGroup, Tooltip, Typography} from '@mui/material';
import {GiHummingbird} from 'react-icons/gi';
import {SelectableList} from '../../components/selectable-list';
import type {Annotation, AnnotationChange} from '../../models/annotation';
import type {Label, LabelNames} from '../../models/label-set';
import type {ProjectLabels} from '../../models/project';
import {formatFrequency, formatTime} from './axis';
import {LabelDot, LabelSelect} from './label-select';
import {frequencyRange, timeRange} from './viewport';

type AnnotationPanelProps = {
    annotations: Annotation[];
    colorOf: (label: string) => string;
    selectedId?: string;
    onSelect: (annotation: Annotation) => void;
    showAll: boolean;
    onShowAllChange: (showAll: boolean) => void;
};

export function AnnotationPanel({
    annotations, colorOf, selectedId, onSelect, showAll, onShowAllChange
}: AnnotationPanelProps) {
    return (
        <>
            <Box sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 1}}>
                <Typography variant="body2" color="textSecondary">
                    {annotations.length === 1 ? '1 annotation' : `${annotations.length} annotations`}
                </Typography>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    aria-label="Whose annotations"
                    value={showAll}
                    onChange={(_, value: boolean | null) => value !== null && onShowAllChange(value)}
                >
                    {[true, false].map(value => (
                        <ToggleButton
                            key={String(value)}
                            value={value}
                            sx={{px: 1.25, py: 0.25, textTransform: 'none', fontSize: 12}}
                        >
                            {value ? 'Everyone' : 'Mine'}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
            </Box>
            <Box sx={{flex: 1, minHeight: 160, px: 0.5}}>
                {annotations.length === 0 ? (
                    <Typography variant="body2" color="textSecondary" sx={{px: 1, py: 3, textAlign: 'center'}}>
                        Nothing here yet. Choose a label, then the box tool, and drag around a sound.
                    </Typography>
                ) : (
                    <SelectableList
                        label="Annotations"
                        items={annotations}
                        rowHeight={48}
                        selectedId={selectedId}
                        onSelect={onSelect}
                        renderItem={annotation => <Summary annotation={annotation} color={colorOf(annotation.primaryLabel.name)}/>}
                    />
                )}
            </Box>
        </>
    );
}

function Summary({annotation, color}: {annotation: Annotation; color: string}) {
    const {primaryLabel, secondaryLabel, points, isOwned, annotatorFullName} = annotation;
    const {min, max} = timeRange(points);
    const details = [
        `${formatTime(min)} – ${formatTime(max)}`,
        secondaryLabel?.name,
        !isOwned && annotatorFullName
    ].filter(Boolean).join(' · ');

    return (
        <>
            <LabelDot color={color}/>
            <Box sx={{minWidth: 0}}>
                <Typography variant="body2" noWrap>{primaryLabel.name}</Typography>
                <Typography variant="caption" component="div" color="textSecondary" noWrap>{details}</Typography>
            </Box>
        </>
    );
}

type AnnotationDetailsProps = {
    annotation: Annotation;
    labels?: ProjectLabels;
    colorOf: (label: string) => string;
    onChange: (change: AnnotationChange) => void;
    onDelete: () => void;
    onZoom: () => void;
    onPlay: () => void;
};

/** The selected annotation. Only its creator can change it. */
export function AnnotationDetails({
    annotation, labels, colorOf, onChange, onDelete, onZoom, onPlay
}: AnnotationDetailsProps) {
    const {id, primaryLabel, secondaryLabel, points, confidence, isOwned, annotatorFullName} = annotation;
    const time = timeRange(points);
    const frequency = frequencyRange(points);

    return (
        <Box
            component="section"
            aria-label="Selected annotation"
            sx={{p: 1.5, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, borderBottom: 1, borderColor: 'divider'}}
        >
            <Box sx={{display: 'flex', alignItems: 'center', gap: 0.5}}>
                <LabelDot color={colorOf(primaryLabel.name)}/>
                <Typography noWrap title={primaryLabel.name} sx={{flex: 1, fontWeight: 600}}>{primaryLabel.name}</Typography>
                <Tooltip title="Play only this (E)">
                    <IconButton size="small" aria-label="Play the annotation" onClick={onPlay}>
                        <PlayArrow fontSize="small"/>
                    </IconButton>
                </Tooltip>
                <Tooltip title="Zoom to it">
                    <IconButton size="small" aria-label="Zoom to the annotation" onClick={onZoom}>
                        <CenterFocusStrong fontSize="small"/>
                    </IconButton>
                </Tooltip>
                {isOwned && (
                    <Tooltip title="Delete (Del)">
                        <IconButton size="small" aria-label="Delete the annotation" onClick={onDelete}>
                            <DeleteOutlined fontSize="small"/>
                        </IconButton>
                    </Tooltip>
                )}
            </Box>
            <Typography variant="body2" color="textSecondary" sx={{fontVariantNumeric: 'tabular-nums'}}>
                {formatTime(time.min)} – {formatTime(time.max)}
                <br/>
                {formatFrequency(frequency.min, 2)} – {formatFrequency(frequency.max, 2)}
            </Typography>
            {isOwned ? (
                <>
                    <LabelSelect
                        isRequired
                        title="Label"
                        labels={labels?.primary ?? []}
                        value={find(primaryLabel, labels?.primary)}
                        colorOf={colorOf}
                        onChange={label => label && onChange({primaryLabel: label})}
                    />
                    {!!labels?.secondary?.length && (
                        <LabelSelect
                            title="Secondary label"
                            labels={labels.secondary}
                            value={secondaryLabel && find(secondaryLabel, labels.secondary)}
                            onChange={label => onChange({secondaryLabel: label ?? null})}
                        />
                    )}
                </>
            ) : (
                <Typography variant="body2" color="textSecondary">
                    {secondaryLabel && <>{secondaryLabel.name}<br/></>}
                    By {annotatorFullName || 'a deleted user'}. Only they can change it.
                </Typography>
            )}
            <Box sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <Typography variant="body2" color="textSecondary">Confidence</Typography>
                <Rating
                    name={`confidence-${id}`}
                    value={confidence}
                    readOnly={!isOwned}
                    icon={<GiHummingbird fontSize="inherit"/>}
                    emptyIcon={<GiHummingbird fontSize="inherit" opacity={0.25}/>}
                    sx={{color: 'primary.main'}}
                    onChange={(_, value) => value && onChange({confidence: value})}
                />
            </Box>
        </Box>
    );
}

/** A label that has been removed from the project is still shown, but cannot be chosen again. */
const find = (names: LabelNames, labels: Label[] = []): Label =>
    labels.find(({name}) => name === names.name) ?? {...names, id: ''};
