import {useField} from 'formik';
import type {ReactNode} from 'react';
import {Col, Form} from 'react-bootstrap';

type FieldProps = {
    /** The name of the value within the form. */
    name: string;
    label: ReactNode;
    /** Width in twelfths of the page. */
    md?: number;
};

type Validity = {isValid: boolean; isInvalid: boolean};

function FormField({name, label, md = 4, children}: FieldProps & {children: (validity: Validity) => ReactNode}) {
    const [, {error, touched}] = useField(name);

    return (
        <Form.Group as={Col} md={md} className="mb-3" controlId={name}>
            <Form.Label>{label}</Form.Label>
            {children({isValid: !error, isInvalid: touched && !!error})}
            <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
            <Form.Control.Feedback type="valid">Looks good!</Form.Control.Feedback>
        </Form.Group>
    );
}

type TextFieldProps = FieldProps & {
    type?: 'text' | 'email' | 'number' | 'datetime-local';
    placeholder?: string;
    /** More than one makes it a text area. */
    rows?: number;
};

export function TextField({type = 'text', placeholder, rows, ...field}: TextFieldProps) {
    const [input] = useField(field.name);

    return (
        <FormField {...field}>
            {validity => (
                <Form.Control
                    {...input}
                    {...validity}
                    {...(rows ? {as: 'textarea', rows} : {type, step: type === 'number' ? 'any' : undefined})}
                    placeholder={placeholder ?? (typeof field.label === 'string' ? field.label : undefined)}
                />
            )}
        </FormField>
    );
}

type SelectFieldProps = FieldProps & {
    options: {id: string; name: string}[];
    placeholder: string;
};

/** An empty string stands for no choice. */
export function SelectField({options, placeholder, ...field}: SelectFieldProps) {
    const [input] = useField<string>(field.name);

    return (
        <FormField {...field}>
            {validity => (
                <Form.Select {...input} {...validity}>
                    <option value="">{placeholder}</option>
                    {options.map(({id, name}) => <option key={id} value={id}>{name}</option>)}
                </Form.Select>
            )}
        </FormField>
    );
}

type FileFieldProps = FieldProps & {
    accept?: string;
    /** Called in addition to storing the file in the form. */
    onSelect?: (file: File) => void;
};

export function FileField({accept, onSelect, ...field}: FileFieldProps) {
    const [{onBlur}, , {setValue}] = useField<File | undefined>(field.name);

    return (
        <FormField {...field}>
            {validity => (
                <Form.Control
                    {...validity}
                    type="file"
                    name={field.name}
                    accept={accept}
                    onBlur={onBlur}
                    onChange={event => {
                        const file = (event.currentTarget as HTMLInputElement).files?.[0];
                        void setValue(file);
                        if (file) onSelect?.(file);
                    }}
                />
            )}
        </FormField>
    );
}

export function SwitchField({name, label, md = 4}: FieldProps) {
    const [input] = useField({name, type: 'checkbox'});

    return (
        <Form.Group as={Col} md={md} className="mb-3" controlId={name}>
            <Form.Check {...input} type="switch" label={label}/>
        </Form.Group>
    );
}
