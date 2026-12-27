import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';

/** The HTTPS certificate that ASP.NET Core uses for development. Without the .NET SDK there is none. */
export function devCertificate() {
    const folder = process.env.APPDATA
        ? join(process.env.APPDATA, 'ASP.NET', 'https')
        : join(homedir(), '.aspnet', 'https');
    const cert = join(folder, 'webapp.pem');
    const key = join(folder, 'webapp.key');

    if (!existsSync(cert) || !existsSync(key)) {
        mkdirSync(folder, {recursive: true});
        const {status} = spawnSync(
            'dotnet',
            ['dev-certs', 'https', '--export-path', cert, '--format', 'Pem', '--no-password'],
            {stdio: 'inherit'}
        );
        if (status !== 0) {
            console.warn('There is no HTTPS development certificate, so the development server uses HTTP.');
            return undefined;
        }
    }

    return {cert: readFileSync(cert), key: readFileSync(key)};
}
