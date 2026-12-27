import {type BaseQueryFn, fetchBaseQuery, type FetchArgs, type FetchBaseQueryError} from '@reduxjs/toolkit/query';

export type ApiError = {
    /** Missing if there was no answer at all. */
    status?: number;
    message: string;
};

// Every write has to repeat this token. It belongs to the signed-in user and comes with the session.
let antiforgeryToken: string | undefined;

export function setAntiforgeryToken(token: string) {
    antiforgeryToken = token;
}

const fetchApi = fetchBaseQuery({
    baseUrl: new URL('/api', window.location.origin).href,
    prepareHeaders: (headers, {type}) => {
        if (type === 'mutation' && antiforgeryToken) headers.set('X-XSRF-TOKEN', antiforgeryToken);
        return headers;
    }
});

/** Sends the login cookie and turns every kind of failure into a message that can be shown. */
export const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (args, api, options) => {
    const result = await fetchApi(args, api, options);
    if (!result.error) return {data: result.data};

    const {status} = result.error;
    return {
        error: {
            status: typeof status === 'number' ? status : 'originalStatus' in result.error
                ? result.error.originalStatus
                : undefined,
            message: messageOf(result.error)
        }
    };
};

function messageOf({status, data}: FetchBaseQueryError): string {
    if (status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR') return 'The server could not be reached.';

    // Business rules send a list of errors, invalid requests a list per field.
    const problem = data as {errors?: string[] | Record<string, string[]>; detail?: string; title?: string} | null;
    const errors = Object.values(problem?.errors ?? {}).flat();
    return errors.join(', ') || problem?.detail || problem?.title || 'The request failed.';
}

export function isApiError(error: unknown): error is ApiError {
    return typeof error === 'object' && error !== null && 'message' in error;
}

export function errorMessage(error: unknown): string {
    return isApiError(error) ? error.message : 'Something went wrong.';
}
