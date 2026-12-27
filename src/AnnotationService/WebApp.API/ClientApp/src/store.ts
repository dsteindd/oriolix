import {configureStore, createListenerMiddleware, isRejectedWithValue} from '@reduxjs/toolkit';
import {setupListeners} from '@reduxjs/toolkit/query';
import {api} from './services/api';
import {isApiError} from './services/base-query';

export function createStore() {
    const listener = createListenerMiddleware();

    // The login can expire at any time. Loading the session again then leads to the login page.
    listener.startListening({
        matcher: isRejectedWithValue,
        effect: ({payload}, {dispatch}) => {
            if (isApiError(payload) && payload.status === 401) dispatch(api.util.invalidateTags(['Session']));
        }
    });

    const store = configureStore({
        reducer: {[api.reducerPath]: api.reducer},
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware().prepend(listener.middleware).concat(api.middleware)
    });
    setupListeners(store.dispatch);
    return store;
}
