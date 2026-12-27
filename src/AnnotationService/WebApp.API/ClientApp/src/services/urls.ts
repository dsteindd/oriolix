/** Addresses that the browser loads by itself: pages of the backend, media and downloads. */

export const accountPages = {
    login: (returnPath: string) => `/Identity/Account/Login?returnUrl=${encodeURIComponent(returnPath)}`,
    register: '/Identity/Account/Register?returnUrl=%2F',
    profile: '/Identity/Account/Manage'
};

export const downloads = {
    audio: (fileId: string) => `/api/files/${fileId}/download`,
    fileAnnotations: (projectId: string, fileId: string) =>
        `/api/projects/${projectId}/files/${fileId}/annotations/download`,
    projectAnnotations: (projectId: string) => `/api/projects/${projectId}/annotations/download`
};

export function spectrogramTileUrl(fileId: string, {level, index}: {level: number; index: number}): string {
    return `/api/files/${fileId}/spectrogram/tiles/${level}/${index}`;
}
