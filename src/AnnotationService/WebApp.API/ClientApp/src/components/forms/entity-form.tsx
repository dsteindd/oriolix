import {Alert, Button, Paper, Stack} from '@mui/material';
import {Formik, type FormikValues} from 'formik';
import type {ReactNode} from 'react';
import type {Schema} from 'yup';
import {errorMessage} from '../../services/base-query';

type EntityFormProps<T> = {
    initialValues: T;
    schema: Schema;
    /** Errors that it throws are shown above the button. */
    onSubmit: (values: T) => Promise<unknown>;
    submitLabel?: string | ((values: T) => string);
    children: ReactNode;
    /** Without a surface of its own, for example in a dialog. */
    isPlain?: boolean;
};

/** A validated form with a submit button. Its fields come from form-fields.tsx. */
export function EntityForm<T extends FormikValues>({
    initialValues, schema, onSubmit, submitLabel = 'Save', children, isPlain = false
}: EntityFormProps<T>) {
    return (
        <Formik
            validateOnMount
            initialValues={initialValues}
            validationSchema={schema}
            onSubmit={async (values, {setStatus}) => {
                setStatus(undefined);
                try {
                    await onSubmit(values);
                } catch (error) {
                    setStatus(errorMessage(error));
                }
            }}
        >
            {({handleSubmit, isSubmitting, isValid, status, values}) => (
                <Paper
                    component="form"
                    noValidate
                    onSubmit={handleSubmit}
                    elevation={0}
                    sx={isPlain ? {bgcolor: 'transparent', pt: 1} : {p: {xs: 2, sm: 3}}}
                >
                    <Stack spacing={2.5}>
                        {children}
                        {status && <Alert severity="error">{status}</Alert>}
                        <Button
                            type="submit"
                            variant="contained"
                            loading={isSubmitting}
                            disabled={isSubmitting || !isValid}
                            sx={{alignSelf: 'start', minWidth: 120}}
                        >
                            {typeof submitLabel === 'string' ? submitLabel : submitLabel(values)}
                        </Button>
                    </Stack>
                </Paper>
            )}
        </Formik>
    );
}
