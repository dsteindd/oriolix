import {useMemo, useState} from 'react';
import {useReportErrors} from '../../components/error-toast';
import type {Annotation, AnnotationChange, NewAnnotation} from '../../models/annotation';
import type {Label, LabelNames} from '../../models/label-set';
import type {ProjectLabels} from '../../models/project';
import {
    useAddAnnotationMutation, useDeleteAnnotationMutation, useEditAnnotationMutation, useGetAnnotationsQuery
} from '../../services/api';

/** How to get back to what was before a change. */
type Undo =
    | {type: 'delete'; id: string}
    | {type: 'edit'; id: string; change: AnnotationChange}
    | {type: 'add'; id: string; annotation: NewAnnotation};

const noAnnotations: Annotation[] = [];
const maxHistory = 100;

/** The annotations of a file, and changes to them that can be undone. */
export function useAnnotations(file: {projectId: string; fileId: string}, labels?: ProjectLabels) {
    const {data: annotations = noAnnotations} = useGetAnnotationsQuery(file);
    const [addAnnotation] = useAddAnnotationMutation();
    const [editAnnotation] = useEditAnnotationMutation();
    const [deleteAnnotation] = useDeleteAnnotationMutation();
    const reportErrors = useReportErrors();

    const [history, setHistory] = useState<Undo[]>([]);
    const [isUndoing, setIsUndoing] = useState(false);
    const remember = (undo: Undo) => setHistory(steps => [...steps, undo].slice(-maxHistory));

    const add = (annotation: NewAnnotation) => reportErrors((async () => {
        const {id} = await addAnnotation({...file, ...annotation}).unwrap();
        remember({type: 'delete', id});
    })());

    const edit = (annotation: Annotation, change: AnnotationChange) => reportErrors((async () => {
        const before = valuesBefore(annotation, change, labels);
        await editAnnotation({...file, id: annotation.id, change}).unwrap();
        if (before) remember({type: 'edit', id: annotation.id, change: before});
        else setHistory([]);
    })());

    const remove = (annotation: Annotation) => reportErrors((async () => {
        const {id, points, confidence} = annotation;
        const copy = findLabels(annotation, labels);
        await deleteAnnotation({...file, id}).unwrap();
        // Without its label it cannot be added again. Undoing something older instead would be a surprise.
        if (copy) remember({type: 'add', id, annotation: {...copy, points, confidence}});
        else setHistory([]);
    })());

    const undo = async () => {
        const step = history.at(-1)!;
        setHistory(steps => steps.slice(0, -1));
        setIsUndoing(true);
        await reportErrors((async () => {
            if (step.type === 'delete') await deleteAnnotation({...file, id: step.id}).unwrap();
            if (step.type === 'edit') await editAnnotation({...file, id: step.id, change: step.change}).unwrap();
            if (step.type === 'add') {
                const {id} = await addAnnotation({...file, ...step.annotation}).unwrap();
                // Older steps still mean the annotation that was deleted.
                setHistory(steps => steps.map(older => (older.id === step.id ? {...older, id} : older)));
            }
        })());
        setIsUndoing(false);
    };

    return {
        annotations,
        add,
        edit,
        remove,
        undo: history.length > 0 && !isUndoing ? () => void undo() : undefined
    };
}

/** Annotations only know the names of their labels, not which labels they were. */
export function useLabelIndex(labels?: ProjectLabels) {
    return useMemo(() => new Map(labels?.primary.map(({name}, index) => [name, index])), [labels]);
}

const find = (names: LabelNames, labels?: Label[]) => labels?.find(({name}) => name === names.name);

function findLabels({primaryLabel, secondaryLabel}: Annotation, labels?: ProjectLabels) {
    const primary = find(primaryLabel, labels?.primary);
    const secondary = secondaryLabel && find(secondaryLabel, labels?.secondary);
    if (!primary || (secondaryLabel && !secondary)) return undefined;
    return {primaryLabel: primary, secondaryLabel: secondary};
}

/** What the change replaces, or nothing if that cannot be restored. */
function valuesBefore(annotation: Annotation, change: AnnotationChange, labels?: ProjectLabels) {
    const before: AnnotationChange = {};
    if (change.points) before.points = annotation.points;
    if (change.confidence) before.confidence = annotation.confidence;
    if (change.primaryLabel) {
        before.primaryLabel = find(annotation.primaryLabel, labels?.primary);
        if (!before.primaryLabel) return undefined;
    }
    if (change.secondaryLabel !== undefined) {
        before.secondaryLabel = annotation.secondaryLabel ? find(annotation.secondaryLabel, labels?.secondary) : null;
        if (before.secondaryLabel === undefined) return undefined;
    }
    return before;
}
