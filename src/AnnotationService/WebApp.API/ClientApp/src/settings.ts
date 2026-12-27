export const colors = {
    primary: '#274275',
    ownAnnotation: '#f00',
    classification: '#00f'
};

export const features = {
    /** Uploading neural networks and classifying files with them. Not offered to users so far. */
    classification: import.meta.env.VITE_CLASSIFICATION === 'true'
};
