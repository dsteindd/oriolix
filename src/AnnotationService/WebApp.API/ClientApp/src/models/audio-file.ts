export type AudioFile = {
    id: string;
    projectId: string;
    name: string;
    uploadedOn: string;
    /** Unknown until the file has been preprocessed. */
    duration?: number;
    sampleRate?: number;
    numAnnotations: number;
    isPreprocessingFinished: boolean;
};

export type AudioFileInput = {
    content: File;
    latitude?: number;
    longitude?: number;
    startedOn?: Date;
};
