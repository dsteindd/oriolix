import react from '@vitejs/plugin-react';
import {defineConfig} from 'vitest/config';
import {devCertificate} from './vite/dev-certificate.ts';
import {licenses} from './vite/licenses.ts';

const {ASPNETCORE_HTTPS_PORT, ASPNETCORE_URLS} = process.env;

const backend = ASPNETCORE_HTTPS_PORT
    ? `https://localhost:${ASPNETCORE_HTTPS_PORT}`
    : (ASPNETCORE_URLS?.split(';')[0] ?? 'https://localhost:7145');

// Everything the backend serves itself: the API, the account pages and what these pages need.
const backendPaths = [
    '/api', '/Identity', '/css', '/js', '/lib', '/favicon.ico', '/TUD_Logo_weiss_228.png',
    '/Privacy', '/ToS', '/Impressum', '/CookiePolicy', '/Error', '/swagger'
];

export default defineConfig(({command, mode}) => ({
    plugins: [react(), licenses()],
    build: {outDir: 'build'},
    server:
        command === 'serve' && mode !== 'test'
            ? {
                port: 44493,
                strictPort: true,
                https: devCertificate(),
                proxy: Object.fromEntries(
                    backendPaths.map(path => [path, {target: backend, secure: false, xfwd: true}])
                )
            }
            : undefined,
    test: {
        environment: 'jsdom',
        environmentOptions: {jsdom: {url: 'http://localhost/'}},
        restoreMocks: true,
        unstubGlobals: true
    }
}));
