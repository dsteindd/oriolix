import type {Label, LabelNames} from './label-set';

export type AnnotationPoint = {
    time: number;
    frequency: number;
};

export type Annotation = {
    id: string;
    annotatorFullName: string;
    primaryLabel: LabelNames;
    secondaryLabel?: LabelNames;
    points: AnnotationPoint[];
    createdAt: string;
    confidence: number;
    isOwned: boolean;
};

export type NewAnnotation = {
    points: AnnotationPoint[];
    primaryLabel: Label;
    secondaryLabel?: Label;
    confidence?: number;
};

/** Everything that is missing stays as it is. */
export type AnnotationChange = {
    points?: AnnotationPoint[];
    primaryLabel?: Label;
    /** Null removes the label. */
    secondaryLabel?: Label | null;
    confidence?: number;
};
