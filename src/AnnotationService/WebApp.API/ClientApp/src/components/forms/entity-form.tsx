import {Formik, type FormikValues} from 'formik';
import type {ReactNode} from 'react';
import {Alert, Button, Col, Form, Row, Spinner} from 'react-bootstrap';
import type {Schema} from 'yup';
import {errorMessage} from '../../services/base-query';

type EntityFormProps<T> = {
    initialValues: T;
    schema: Schema;
    /** Errors that it throws are shown above the button. */
    onSubmit: (values: T) => Promise<unknown>;
    children: ReactNode;
};

/** A validated form with a submit button. Its fields come from form-fields.tsx. */
export function EntityForm<T extends FormikValues>({initialValues, schema, onSubmit, children}: EntityFormProps<T>) {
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
            {({handleSubmit, isSubmitting, isValid, status}) => (
                <Form noValidate onSubmit={handleSubmit}>
                    {children}
                    <Row>
                        <Col md="4" className="d-grid">
                            {status && <Alert variant="danger">{status}</Alert>}
                            <Button className="mb-3" type="submit" disabled={isSubmitting || !isValid}>
                                {isSubmitting ? <Spinner animation="grow" size="sm" aria-label="Submitting"/> : 'Submit'}
                            </Button>
                        </Col>
                    </Row>
                </Form>
            )}
        </Formik>
    );
}
