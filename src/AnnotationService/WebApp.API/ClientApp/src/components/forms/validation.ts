import {mixed, string} from 'yup';

export function fileExtension(fileName: string): string | undefined {
    const extension = fileName.split('.').at(-1)?.toLowerCase();
    return extension === fileName.toLowerCase() ? undefined : extension;
}

/** A name that says something: 5 to 30 characters. */
export const descriptiveName = (kind: string) =>
    string()
        .required('Please choose a name')
        .min(5, `Please choose a descriptive name of your ${kind} with at least 5 characters`)
        .max(30, `Please choose a descriptive name of your ${kind} with at most 30 characters`);

export const requiredFile = (extensions: string[]) =>
    mixed<File>()
        .required('File is required')
        .test(
            'extension',
            `Only ${extensions.map(extension => `.${extension}`).join(', ')} files are supported`,
            file => !file || extensions.includes(fileExtension(file.name) ?? '')
        );
