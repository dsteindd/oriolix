import type {Label} from './label-set';

export type Project = {
    id: string;
    name: string;
    description?: string;
    ownerName: string;
    isOwner: boolean;
    primaryLabelSetId?: string;
    secondaryLabelSetId?: string;
};

export type ProjectInput = {
    name: string;
    description?: string;
    primaryLabelSetId: string;
    secondaryLabelSetId?: string;
};

export type ProjectLabels = {
    primary: Label[];
    secondary?: Label[];
};

export type Share = {
    userId: string;
    userName: string;
    email: string;
};
