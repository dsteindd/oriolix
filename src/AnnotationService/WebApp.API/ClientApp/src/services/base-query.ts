import {type BaseQueryFn, fetchBaseQuery, type FetchArgs} from '@reduxjs/toolkit/query';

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

/** Read methods do not need them. */
export function antiforgeryHeaders(): Record<string, string> {
    return antiforgeryToken ? {'X-XSRF-TOKEN': antiforgeryToken} : {};
}

const fetchApi = fetchBaseQuery({
    baseUrl: new URL('/api', window.location.origin).href,
    prepareHeaders: (headers, {type}) => {
        if (type === 'mutation') {
            for (const [name, value] of Object.entries(antiforgeryHeaders())) headers.set(name, value);
        }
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
            message: status === 'FETCH_ERROR' || status === 'TIMEOUT_ERROR'
                ? 'The server could not be reached.'
                : messageOf(result.error.data)
        }
    };
};

/** The reason that the backend gives in its answer. */
export function messageOf(data: unknown): string {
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
