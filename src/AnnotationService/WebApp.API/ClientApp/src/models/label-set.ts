export type LabelSet = {
    id: string;
    name: string;
    description: string;
    numberOfLabels: number;
    isPublic: boolean;
    isOwner: boolean;
};

export type LabelNames = {
    name: string;
    altName?: string;
};

export type Label = LabelNames & {
    id: string;
};

export type LabelSetInput = {
    name: string;
    description: string;
    isPublic: boolean;
    labels: LabelNames[];
};
