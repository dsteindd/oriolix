import {expect, it} from 'vitest';
import {parseLabels} from './parse-labels';

it('reads one label per line and skips empty lines', () => {
    expect(parseLabels('Turdus merula, Amsel\r\nParus major\n\n')).toEqual([
        {name: 'Turdus merula', altName: 'Amsel'},
        {name: 'Parus major', altName: ''}
    ]);
});
