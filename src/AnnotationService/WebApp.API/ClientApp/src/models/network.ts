export type Network = {
    id: string;
    name: string;
    description?: string;
    isPublic: boolean;
    numberOfLabels: number;
    isOwner: boolean;
};

export type NetworkInput = {
    name: string;
    description: string;
    isPublic: boolean;
};

export type NetworkUpload = NetworkInput & {
    networkFile: File;
    labelFile: File;
};

export type Classification = {
    id: string;
    fromTime: number;
    toTime: number;
    label: string;
    confidence?: number;
};

export type ClassificationReport = {
    id: string;
    status: 'Pending' | 'Done';
    classifications: Classification[];
};
