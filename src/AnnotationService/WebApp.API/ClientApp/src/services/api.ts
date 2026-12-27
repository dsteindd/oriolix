import {createApi} from '@reduxjs/toolkit/query/react';
import type {Annotation, AnnotationChange, NewAnnotation} from '../models/annotation';
import type {AudioFile, AudioFileInput} from '../models/audio-file';
import type {LabelSet, LabelSetInput} from '../models/label-set';
import type {ClassificationReport, Network, NetworkInput, NetworkUpload} from '../models/network';
import type {Project, ProjectInput, ProjectLabels, Share} from '../models/project';
import type {SessionUser, User} from '../models/session';
import type {SpectrogramSize} from '../models/spectrogram';
import type {SystemStatus} from '../models/status';
import {type ApiError, baseQuery, setAntiforgeryToken} from './base-query';
import {type OnProgress, upload} from './upload';

type FileKey = {projectId: string; fileId: string};

/** All requests to the backend. A write names the cached data it outdates, which is then loaded again. */
export const api = createApi({
    baseQuery,
    tagTypes: ['Session', 'Project', 'Share', 'File', 'Annotation', 'LabelSet', 'User', 'Network'],
    endpoints: build => ({
        // Session
        getSession: build.query<SessionUser | null, void>({
            query: () => 'account/session',
            transformResponse: (session: {user: SessionUser | null; antiforgeryToken: string}) => {
                setAntiforgeryToken(session.antiforgeryToken);
                return session.user;
            },
            providesTags: ['Session']
        }),
        logout: build.mutation<void, void>({
            query: () => ({url: 'account/logout', method: 'POST'})
        }),

        // Projects
        getProjects: build.query<Project[], void>({
            query: () => 'projects',
            providesTags: ['Project']
        }),
        getProject: build.query<Project, string>({
            query: id => `projects/${id}`,
            providesTags: ['Project']
        }),
        addProject: build.mutation<void, ProjectInput>({
            query: body => ({url: 'projects', method: 'POST', body}),
            invalidatesTags: ['Project']
        }),
        editProject: build.mutation<void, ProjectInput & {id: string}>({
            query: ({id, ...body}) => ({url: `projects/${id}`, method: 'PUT', body}),
            invalidatesTags: ['Project', 'LabelSet']
        }),
        deleteProject: build.mutation<void, string>({
            query: id => ({url: `projects/${id}`, method: 'DELETE'}),
            invalidatesTags: ['Project']
        }),
        getShares: build.query<Share[], string>({
            query: projectId => `projects/${projectId}/shares`,
            providesTags: ['Share']
        }),
        share: build.mutation<void, {projectId: string; mail: string}>({
            query: ({projectId, mail}) => ({url: `projects/${projectId}/share`, method: 'PATCH', body: {mail}}),
            invalidatesTags: ['Share']
        }),
        unshare: build.mutation<void, {projectId: string; userId: string}>({
            query: ({projectId, userId}) => ({
                url: `projects/${projectId}/unshare`,
                method: 'PATCH',
                body: {userId}
            }),
            invalidatesTags: ['Share']
        }),

        // Audio files
        getFiles: build.query<AudioFile[], string>({
            query: projectId => `projects/${projectId}/files`,
            transformResponse: (files: AudioFile[]) =>
                files.sort((a, b) => Date.parse(b.uploadedOn) - Date.parse(a.uploadedOn)),
            providesTags: ['File']
        }),
        getFile: build.query<AudioFile, FileKey>({
            query: ({projectId, fileId}) => `projects/${projectId}/files/${fileId}`,
            providesTags: ['File']
        }),
        addFile: build.mutation<null, AudioFileInput & {projectId: string; onProgress?: OnProgress}>({
            queryFn: async ({projectId, content, latitude, longitude, startedOn, onProgress}) => {
                const form = toFormData({file: content, latitude, longitude, startedOn: startedOn?.toISOString()});
                try {
                    await upload(`/api/projects/${projectId}/files`, form, onProgress);
                    return {data: null};
                } catch (error) {
                    return {error: error as ApiError};
                }
            },
            invalidatesTags: ['File']
        }),
        deleteFile: build.mutation<void, string>({
            query: id => ({url: `files/${id}`, method: 'DELETE'}),
            invalidatesTags: ['File']
        }),

        retryPreprocessing: build.mutation<void, string>({
            query: id => ({url: `files/${id}/preprocessing`, method: 'POST'}),
            invalidatesTags: ['File']
        }),
        getSpectrogram: build.query<SpectrogramSize, string>({
            query: fileId => `files/${fileId}/spectrogram`
        }),

        // Annotations
        getAnnotations: build.query<Annotation[], FileKey>({
            query: ({projectId, fileId}) => `projects/${projectId}/files/${fileId}/annotations`,
            transformResponse: (annotations: Annotation[]) =>
                annotations.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
            providesTags: ['Annotation']
        }),
        addAnnotation: build.mutation<{id: string}, FileKey & NewAnnotation>({
            query: ({fileId, primaryLabel, secondaryLabel, points, confidence}) => ({
                url: `files/${fileId}/annotations`,
                method: 'POST',
                body: {points, confidence, primaryLabelId: primaryLabel.id, secondaryLabelId: secondaryLabel?.id}
            }),
            async onQueryStarted({projectId, fileId, primaryLabel, secondaryLabel, points, confidence}, {dispatch, queryFulfilled}) {
                try {
                    const {data: {id}} = await queryFulfilled;
                    // Already shown while the list is loaded again, so that the outline does not disappear in between.
                    dispatch(api.util.updateQueryData('getAnnotations', {projectId, fileId}, annotations => {
                        annotations.push({
                            id, points, primaryLabel, secondaryLabel, confidence: confidence ?? 5,
                            isOwned: true, annotatorFullName: '', createdAt: new Date().toISOString()
                        });
                    }));
                } catch {
                    // Whoever added the annotation shows the error.
                }
            },
            // The file list shows the number of annotations.
            invalidatesTags: ['Annotation', 'File']
        }),
        editAnnotation: build.mutation<void, FileKey & {id: string; change: AnnotationChange}>({
            query: ({fileId, id, change: {points, primaryLabel, secondaryLabel, confidence}}) => ({
                url: `files/${fileId}/annotations/${id}`,
                method: 'PATCH',
                body: {
                    points,
                    confidence,
                    primaryLabelId: primaryLabel?.id,
                    secondaryLabelId: secondaryLabel?.id,
                    removeSecondaryLabel: secondaryLabel === null
                }
            }),
            onQueryStarted({projectId, fileId, id, change}, {dispatch, queryFulfilled}) {
                const {secondaryLabel, ...others} = change;
                const patch = dispatch(api.util.updateQueryData('getAnnotations', {projectId, fileId}, annotations => {
                    const annotation = annotations.find(candidate => candidate.id === id);
                    if (!annotation) return;
                    Object.assign(annotation, others);
                    if (secondaryLabel !== undefined) annotation.secondaryLabel = secondaryLabel ?? undefined;
                }));
                queryFulfilled.catch(patch.undo);
            },
            invalidatesTags: ['Annotation']
        }),
        deleteAnnotation: build.mutation<void, FileKey & {id: string}>({
            query: ({fileId, id}) => ({url: `files/${fileId}/annotations/${id}`, method: 'DELETE'}),
            onQueryStarted({projectId, fileId, id}, {dispatch, queryFulfilled}) {
                const patch = dispatch(api.util.updateQueryData('getAnnotations', {projectId, fileId}, annotations =>
                    annotations.filter(annotation => annotation.id !== id)));
                queryFulfilled.catch(patch.undo);
            },
            invalidatesTags: ['Annotation', 'File']
        }),

        // Label sets
        getLabelSets: build.query<LabelSet[], void>({
            query: () => 'label-sets',
            providesTags: ['LabelSet']
        }),
        getProjectLabels: build.query<ProjectLabels, string>({
            query: projectId => `projects/${projectId}/labels`,
            providesTags: ['LabelSet']
        }),
        addLabelSet: build.mutation<void, LabelSetInput>({
            query: ({labels, ...labelSet}) => ({
                url: 'label-sets',
                method: 'POST',
                body: {
                    ...labelSet,
                    labelNames: labels.map(label => label.name),
                    labelAltNames: labels.map(label => label.altName ?? '')
                }
            }),
            invalidatesTags: ['LabelSet']
        }),
        deleteLabelSet: build.mutation<void, string>({
            query: id => ({url: `label-sets/${id}`, method: 'DELETE'}),
            invalidatesTags: ['LabelSet']
        }),

        // Users
        getUsers: build.query<User[], void>({
            query: () => 'users',
            providesTags: ['User']
        }),
        setAdmin: build.mutation<void, {userId: string; shouldBeAdmin: boolean}>({
            query: ({userId, shouldBeAdmin}) => ({
                url: `users/${userId}/roles`,
                method: 'PATCH',
                body: {shouldBeAdmin}
            }),
            invalidatesTags: ['User']
        }),

        getStatus: build.query<SystemStatus, void>({
            query: () => 'status'
        }),

        // Neural networks
        getNetworks: build.query<Network[], void>({
            query: () => 'classifiers',
            providesTags: ['Network']
        }),
        getNetwork: build.query<Network, string>({
            query: id => `classifiers/${id}`,
            providesTags: ['Network']
        }),
        addNetwork: build.mutation<void, NetworkUpload>({
            query: network => ({url: 'classifiers', method: 'POST', body: toFormData(network)}),
            invalidatesTags: ['Network']
        }),
        editNetwork: build.mutation<void, NetworkInput & {id: string}>({
            query: ({id, ...body}) => ({url: `classifiers/${id}/edit`, method: 'PUT', body}),
            invalidatesTags: ['Network']
        }),
        deleteNetwork: build.mutation<void, string>({
            query: id => ({url: `classifiers/${id}`, method: 'DELETE'}),
            invalidatesTags: ['Network']
        }),
        classifyFile: build.mutation<ClassificationReport, {fileId: string; networkModelId: string}>({
            query: body => ({url: 'classify-file', method: 'POST', body})
        }),
        getReport: build.query<ClassificationReport, string>({
            query: id => `classifications/${id}`,
            transformResponse: (report: ClassificationReport) => ({
                ...report,
                classifications: report.classifications.sort((a, b) => a.fromTime - b.fromTime)
            })
        })
    })
});

function toFormData(values: Record<string, string | number | boolean | File | undefined>): FormData {
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) {
        if (value !== undefined) data.append(key, value instanceof File ? value : String(value));
    }
    return data;
}

export const {
    useGetSessionQuery,
    useLogoutMutation,
    useGetProjectsQuery,
    useGetProjectQuery,
    useAddProjectMutation,
    useEditProjectMutation,
    useDeleteProjectMutation,
    useGetSharesQuery,
    useShareMutation,
    useUnshareMutation,
    useGetFilesQuery,
    useGetFileQuery,
    useAddFileMutation,
    useRetryPreprocessingMutation,
    useGetSpectrogramQuery,
    useDeleteFileMutation,
    useGetAnnotationsQuery,
    useAddAnnotationMutation,
    useDeleteAnnotationMutation,
    useEditAnnotationMutation,
    useGetLabelSetsQuery,
    useGetProjectLabelsQuery,
    useAddLabelSetMutation,
    useDeleteLabelSetMutation,
    useGetUsersQuery,
    useSetAdminMutation,
    useGetStatusQuery,
    useGetNetworksQuery,
    useGetNetworkQuery,
    useAddNetworkMutation,
    useEditNetworkMutation,
    useDeleteNetworkMutation,
    useClassifyFileMutation,
    useGetReportQuery
} = api;
