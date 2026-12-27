/** Overdue files should be finished by now, but may still get there. */
export type AudioFileStatus = 'Processing' | 'Overdue' | 'Failed' | 'Ready';

export type AudioFile = {
    id: string;
    projectId: string;
    name: string;
    uploadedOn: string;
    startedOn?: string;
    /** Unknown until the file has been preprocessed. */
    duration?: number;
    sampleRate?: number;
    numAnnotations: number;
    status: AudioFileStatus;
};

export type AudioFileInput = {
    content: File;
    latitude?: number;
    longitude?: number;
    startedOn?: Date;
};
