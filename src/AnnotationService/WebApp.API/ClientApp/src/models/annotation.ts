import type {LabelNames} from './label-set';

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

export type AnnotationInput = {
    primaryLabelId: string;
    secondaryLabelId?: string;
    points: AnnotationPoint[];
};
