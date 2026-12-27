import {cleanup, render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {App} from './App';
import {createStore} from './store';
import * as browser from './utils/browser';

const labelSet = {id: 'l1', name: 'Garden birds', description: '', numberOfLabels: 2, isPublic: true, isOwner: false};
const project = {id: 'p1', name: 'Garden', ownerName: 'Ada', isOwner: true, primaryLabelSetId: 'l1'};

let user: {id: string; name: string; isAdmin: boolean} | null;
let responses: Record<string, unknown>;
let writes: {method: string; path: string; body: unknown}[];

beforeEach(() => {
    user = {id: '1', name: 'Ada', isAdmin: false};
    responses = {'/api/projects': [project], '/api/label-sets': [labelSet], '/api/projects/p1': project};
    writes = [];
    vi.stubGlobal('fetch', async (request: Request) => {
        const path = new URL(request.url).pathname;
        if (request.method !== 'GET') {
            writes.push({method: request.method, path, body: await request.json().catch(() => undefined)});
            return new Response(null, {status: 204});
        }
        const body = path === '/api/account/session' ? {user, antiforgeryToken: 't'} : responses[path];
        return Response.json(body ?? {title: 'Not Found'}, {status: body ? 200 : 404});
    });
});
afterEach(() => {
    cleanup();
    localStorage.clear();
});

const open = (path: string) =>
    render(
        <Provider store={createStore()}>
            <MemoryRouter initialEntries={[path]}><App/></MemoryRouter>
        </Provider>
    );

it('sends visitors to the login page and back', async () => {
    user = null;
    const navigateTo = vi.spyOn(browser, 'navigateTo').mockImplementation(() => {});
    open('/projects/p1/files');
    await waitFor(() =>
        expect(navigateTo).toHaveBeenCalledWith('/Identity/Account/Login?returnUrl=%2Fprojects%2Fp1%2Ffiles'));
});

it('lists projects and offers their owner to manage them', async () => {
    responses['/api/projects'] = [project, {...project, id: 'p2', name: 'Forest', ownerName: 'Bo', isOwner: false}];
    open('/');

    expect(await screen.findByText('Owned')).toBeTruthy();
    expect(screen.getByText('Shared (by Bo)')).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Actions for Forest'})).toHaveProperty('disabled', true);

    await userEvent.click(screen.getByRole('button', {name: 'Actions for Garden'}));
    expect(screen.getByRole('menuitem', {name: /Download/}).getAttribute('href'))
        .toBe('/api/projects/p1/annotations/download');

    await userEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', {name: 'Delete'}));
    await waitFor(() => expect(writes).toEqual([{method: 'DELETE', path: '/api/projects/p1', body: undefined}]));
});

it('remembers whether it is light or dark', async () => {
    const {unmount} = open('/projects');
    await userEvent.click(await screen.findByRole('button', {name: 'Account'}));
    await userEvent.click(screen.getByRole('menuitemradio', {name: 'Dark'}));
    // color-mode.js and site.css rely on these names.
    await waitFor(() => expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark'));
    expect(localStorage.getItem('mui-mode')).toBe('dark');
    unmount();

    open('/projects');
    await userEvent.click(await screen.findByRole('button', {name: 'Account'}));
    expect(screen.getByRole('menuitemradio', {checked: true}).textContent).toBe('Dark');
});

it('validates and edits a project', async () => {
    open('/projects/p1/edit');
    const name = await screen.findByLabelText('Project Name');
    expect(name).toHaveProperty('value', 'Garden');

    await userEvent.clear(name);
    await userEvent.type(name, 'Bird');
    await userEvent.tab();
    expect(await screen.findByText(/at least 5 characters/)).toBeTruthy();

    await userEvent.type(name, 's 2026');
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toMatchObject({
        method: 'PUT',
        path: '/api/projects/p1',
        body: {name: 'Birds 2026', primaryLabelSetId: 'l1'}
    });
    expect(await screen.findByText('Owned')).toBeTruthy();
});

it('adds a label set from labels that were typed in', async () => {
    open('/add-label-set');
    await userEvent.type(await screen.findByLabelText('Label Set Name'), 'Songbirds');
    await userEvent.type(screen.getByLabelText('Label Set Description'), 'Birds that sing');
    await userEvent.click(screen.getByRole('button', {name: 'Type them in'}));
    await userEvent.type(screen.getByLabelText('Label Name'), 'Turdus merula');
    await userEvent.type(screen.getByLabelText('Label Alternative Name'), 'Amsel{Enter}');
    expect(writes).toEqual([]);

    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(writes[0]?.body).toEqual({
        name: 'Songbirds',
        description: 'Birds that sing',
        isPublic: false,
        labelNames: ['Turdus merula'],
        labelAltNames: ['Amsel']
    }));
});

it('keeps the user list to administrators', async () => {
    open('/users');
    expect(await screen.findByText('You are not allowed to view this page!')).toBeTruthy();
});

it('offers to process files again that failed', async () => {
    const file = {id: 'f1', projectId: 'p1', name: 'broken.wav', uploadedOn: '2026-01-01', numAnnotations: 0};
    responses['/api/projects/p1/files'] = [
        {...file, status: 'Failed'},
        {...file, id: 'f2', name: 'new.wav', status: 'Processing'}
    ];
    open('/projects/p1/files');

    expect(await screen.findByText(/could not be processed/)).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Actions for new.wav'})).toHaveProperty('disabled', true);
    await userEvent.click(screen.getByRole('button', {name: 'Actions for broken.wav'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Process Again'}));
    await waitFor(() => expect(writes).toMatchObject([{method: 'POST', path: '/api/files/f1/preprocessing'}]));
});

it('shows administrators what does not work', async () => {
    user = {id: '1', name: 'Ada', isAdmin: true};
    responses['/api/status'] = {
        status: 'Unhealthy',
        checkedOn: '2026-01-01T10:00:00Z',
        services: [
            {name: 'Database', status: 'Healthy'},
            {name: 'Worker', status: 'Unhealthy', description: 'The worker is not running'}
        ]
    };
    open('/status');
    expect(await screen.findByText('Not working: The worker is not running')).toBeTruthy();
    expect(screen.getByText('Working')).toBeTruthy();
});
