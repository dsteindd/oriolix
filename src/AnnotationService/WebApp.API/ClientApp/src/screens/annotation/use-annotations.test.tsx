import {act, cleanup, renderHook, waitFor} from '@testing-library/react';
import type {PropsWithChildren} from 'react';
import {Provider} from 'react-redux';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import type {Annotation} from '../../models/annotation';
import {createStore} from '../../store';
import {useAnnotations} from './use-annotations';

const labels = {primary: [{id: 'l1', name: 'Song'}, {id: 'l2', name: 'Call'}]};
const file = {projectId: 'p1', fileId: 'f1'};
const points = [{time: 1, frequency: 100}, {time: 2, frequency: 200}, {time: 3, frequency: 100}];

let stored: Annotation[];
let nextId: number;

// Behaves like the backend.
beforeEach(() => {
    stored = [];
    nextId = 1;
    vi.stubGlobal('fetch', async (request: Request) => {
        const id = new URL(request.url).pathname.split('/')[5];
        if (request.method === 'GET') return Response.json(stored);
        if (request.method === 'DELETE') stored = stored.filter(annotation => annotation.id !== id);

        const {primaryLabelId, ...values} = request.method === 'DELETE' ? {} : await request.json();
        const label = labels.primary.find(({id}) => id === primaryLabelId);
        const change = label ? {...values, primaryLabel: {name: label.name}} : values;
        if (request.method === 'POST') {
            const annotation = {confidence: 5, isOwned: true, createdAt: '2026-01-01', annotatorFullName: 'Ada'};
            stored = [...stored, {...annotation, ...change, id: `a${nextId++}`}];
            return Response.json({id: stored.at(-1)!.id}, {status: 201});
        }
        if (request.method === 'PATCH') {
            if (!stored.some(annotation => annotation.id === id)) return Response.json({title: 'Not Found'}, {status: 404});
            stored = stored.map(annotation => (annotation.id === id ? {...annotation, ...change} : annotation));
        }
        return new Response(null, {status: 204});
    });
});
afterEach(cleanup);

function start() {
    const store = createStore();
    const wrapper = ({children}: PropsWithChildren) => <Provider store={store}>{children}</Provider>;
    return renderHook(() => useAnnotations(file, labels), {wrapper}).result;
}

it('undoes changes one by one, also those before an annotation was deleted', async () => {
    const result = start();
    expect(result.current.undo).toBeUndefined();
    const shown = () => result.current.annotations.map(({primaryLabel, confidence}) => [primaryLabel.name, confidence]);
    const undo = async (expected: unknown[]) => {
        await waitFor(() => expect(result.current.undo).toBeDefined());
        act(() => result.current.undo!());
        await waitFor(() => expect(shown()).toEqual(expected));
    };

    await act(() => result.current.add({points, primaryLabel: labels.primary[0]}));
    await waitFor(() => expect(shown()).toEqual([['Song', 5]]));
    await act(() => result.current.edit(result.current.annotations[0], {primaryLabel: labels.primary[1]}));
    await act(() => result.current.edit(result.current.annotations[0], {confidence: 2}));
    await waitFor(() => expect(shown()).toEqual([['Call', 2]]));
    await act(() => result.current.remove(result.current.annotations[0]));
    await waitFor(() => expect(shown()).toEqual([]));

    await undo([['Call', 2]]);
    expect(stored[0]).toMatchObject({id: 'a2', points});
    await undo([['Call', 5]]);
    await undo([['Song', 5]]);
    await undo([]);
    await waitFor(() => expect(stored).toEqual([]));
    expect(result.current.undo).toBeUndefined();
});

it('undoes nothing older after a change that cannot be undone', async () => {
    stored = [{
        id: 'old', points, primaryLabel: {name: 'Removed'}, confidence: 5, isOwned: true, createdAt: '2026-01-01',
        annotatorFullName: 'Ada'
    }];
    const result = start();
    await waitFor(() => expect(result.current.annotations).toHaveLength(1));
    await act(() => result.current.edit(result.current.annotations[0], {confidence: 1}));
    expect(result.current.undo).toBeDefined();

    await act(() => result.current.remove(result.current.annotations[0]));
    expect(stored).toEqual([]);
    expect(result.current.undo).toBeUndefined();
});
