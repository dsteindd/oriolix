import {expect, it} from 'vitest';
import {recordingStartFromFileName, toDateTimeInput} from './recording-start';

it('reads the recording time from the names that AudioMoth gives', () => {
    const start = recordingStartFromFileName('20220514_063000.WAV');
    expect(start && toDateTimeInput(start)).toBe('2022-05-14T06:30:00');
    expect(recordingStartFromFileName('blackbird.wav')).toBeUndefined();
});
