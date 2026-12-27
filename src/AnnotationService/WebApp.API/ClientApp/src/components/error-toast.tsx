import {Alert, Snackbar} from '@mui/material';
import {createContext, type PropsWithChildren, use, useCallback, useState} from 'react';
import {errorMessage} from '../services/base-query';

type ReportErrors = (action: Promise<unknown>) => Promise<boolean>;

const ErrorToastContext = createContext<ReportErrors>(async action => {
    await action;
    return true;
});

export function ErrorToastProvider({children}: PropsWithChildren) {
    const [message, setMessage] = useState<string>();

    const reportErrors = useCallback<ReportErrors>(async action => {
        try {
            await action;
            return true;
        } catch (error) {
            setMessage(errorMessage(error));
            return false;
        }
    }, []);

    return (
        <ErrorToastContext value={reportErrors}>
            {children}
            <Snackbar
                open={message !== undefined}
                autoHideDuration={8000}
                onClose={(_, reason) => reason !== 'clickaway' && setMessage(undefined)}
            >
                <Alert severity="error" variant="filled" onClose={() => setMessage(undefined)}>{message}</Alert>
            </Snackbar>
        </ErrorToastContext>
    );
}

/** Returns a function that waits for an action, shows its error if it fails, and tells whether it succeeded. */
export const useReportErrors = () => use(ErrorToastContext);
