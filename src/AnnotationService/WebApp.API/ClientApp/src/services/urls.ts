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

type Section = {minT: number; maxT: number; minF: number; maxF: number};

/** Rounded, because the browser can only reuse an image that it has loaded with exactly the same address. */
export function spectrogramUrl(fileId: string, {minT, maxT, minF, maxF}: Section, maxWidth: number): string {
    const query = new URLSearchParams({
        minTime: minT.toFixed(3),
        maxTime: maxT.toFixed(3),
        minFrequency: minF.toFixed(1),
        maxFrequency: maxF.toFixed(1),
        maxWidth: String(maxWidth)
    });
    return `/api/files/${fileId}/spectrogram/image?${query}`;
}
