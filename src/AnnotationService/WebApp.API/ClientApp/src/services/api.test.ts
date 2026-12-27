import {beforeEach, describe, expect, it, vi} from 'vitest';
import {createStore} from '../store';
import {api} from './api';

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json'}});
const session = () => json({user: {id: '1', name: 'Ada', isAdmin: false}, antiforgeryToken: 'token-1'});

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
const requests = () => fetchMock.mock.calls.map(([request]) => request);

beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
});

describe('api', () => {
    it('sends the token of the session with every write', async () => {
        const store = createStore();
        fetchMock.mockResolvedValueOnce(session());
        await store.dispatch(api.endpoints.getSession.initiate());

        fetchMock.mockResolvedValueOnce(new Response(null, {status: 204}));
        await store.dispatch(api.endpoints.deleteProject.initiate('42')).unwrap();

        const request = requests()[1];
        expect([request.method, new URL(request.url).pathname]).toEqual(['DELETE', '/api/projects/42']);
        expect(request.headers.get('X-XSRF-TOKEN')).toBe('token-1');
    });

    it.each([
        [json({errors: ['The name is taken', 'No labels']}, 409), 'The name is taken, No labels'],
        [json({title: 'Invalid', errors: {Name: ['Name is required']}}, 400), 'Name is required'],
        [json({title: 'Not Found', detail: 'There is no such project'}, 404), 'There is no such project'],
        [new Response('<html>', {status: 502}), 'The request failed.']
    ])('turns failure %# into a message', async (response, message) => {
        fetchMock.mockResolvedValueOnce(response.clone());
        const {error} = await createStore().dispatch(api.endpoints.getProject.initiate('42'));
        expect(error).toEqual({status: response.status, message});
    });

    it('says when the server cannot be reached', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
        const {error} = await createStore().dispatch(api.endpoints.getProject.initiate('42'));
        expect(error).toEqual({status: undefined, message: 'The server could not be reached.'});
    });

    it('loads the session again when the login has expired', async () => {
        const store = createStore();
        fetchMock.mockImplementation(async request =>
            request.url.endsWith('/session') ? session() : json({title: 'Unauthorized'}, 401));
        await store.dispatch(api.endpoints.getSession.initiate());

        await store.dispatch(api.endpoints.getProjects.initiate());

        await vi.waitFor(() =>
            expect(requests().filter(({url}) => url.endsWith('/session'))).toHaveLength(2));
    });
});
