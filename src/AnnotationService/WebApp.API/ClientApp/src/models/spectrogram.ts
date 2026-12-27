/** Describes the whole spectrogram. The time axis is linear, the frequency axis is a mel scale. */
export type SpectrogramSize = {
    /** Columns, spread over the duration of the file. */
    width: number;
    /** Rows, from 0 Hz at the bottom to the highest frequency of the file. */
    height: number;
    tileWidth: number;
};
