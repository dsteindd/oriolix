import {type ApiError, antiforgeryHeaders, messageOf} from './base-query';

/** The part that has been sent, from 0 to 1. */
export type OnProgress = (share: number) => void;

/** Sends a form like the other requests do, but tells how far it is, which fetch cannot. */
export function upload(url: string, form: FormData, onProgress?: OnProgress): Promise<void> {
    return new Promise((resolve, reject: (error: ApiError) => void) => {
        const request = new XMLHttpRequest();
        request.open('POST', url);
        for (const [name, value] of Object.entries(antiforgeryHeaders())) request.setRequestHeader(name, value);

        request.upload.onprogress = ({loaded, total, lengthComputable}) => {
            if (lengthComputable) onProgress?.(loaded / total);
        };
        request.onload = () => {
            const {status, responseText} = request;
            if (status >= 200 && status < 300) resolve();
            else reject({status, message: messageOf(parse(responseText))});
        };
        request.onerror = () => reject({message: 'The server could not be reached.'});
        request.send(form);
    });
}

function parse(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return null; // For example an error page of a proxy.
    }
}
