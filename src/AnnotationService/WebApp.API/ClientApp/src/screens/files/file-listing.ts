import {byText, type Listing} from '../../components/listing';
import type {AudioFile} from '../../models/audio-file';

const byStart = (a: AudioFile, b: AudioFile) => {
    // Recordings without a known start come last.
    if (!a.startedOn || !b.startedOn) return Number(!a.startedOn) - Number(!b.startedOn);
    return Date.parse(a.startedOn) - Date.parse(b.startedOn);
};

export const fileListing: Listing<AudioFile> = {
    textOf: ({name}) => name,
    sortings: {
        added: {label: 'First added'},
        newest: {label: 'Last added', compare: (a, b) => Date.parse(b.uploadedOn) - Date.parse(a.uploadedOn)},
        name: {label: 'Name', compare: byText(({name}) => name)},
        start: {label: 'Recording start', compare: byStart},
        annotations: {label: 'Fewest annotations', compare: (a, b) => a.numAnnotations - b.numAnnotations}
    }
};
