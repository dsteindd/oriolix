import {readFileSync} from 'node:fs';
import type {Plugin} from 'vite';

const moduleId = 'virtual:licenses';

/** Provides the licenses of all dependencies, read from the installed packages, so the list is never out of date. */
export function licenses(): Plugin {
    return {
        name: 'licenses',
        resolveId: id => (id === moduleId ? `\0${moduleId}` : undefined),
        load(id) {
            if (id !== `\0${moduleId}`) return undefined;

            const {dependencies} = readPackage('.');
            const entries = Object.keys(dependencies)
                .sort()
                .map(name => {
                    const {version, license, repository, homepage} = readPackage(`node_modules/${name}`);
                    return {name, version, license, url: repositoryUrl(repository) ?? homepage};
                });
            return `export default ${JSON.stringify(entries)}`;
        }
    };
}

function readPackage(folder: string) {
    return JSON.parse(readFileSync(new URL(`../${folder}/package.json`, import.meta.url), 'utf8'));
}

function repositoryUrl(repository?: string | {url: string}): string | undefined {
    const url = typeof repository === 'string' ? repository : repository?.url;
    if (!url) return undefined;

    // Packages use git+https://, git:// and ssh addresses as well as the short form "owner/name".
    const path = /github\.com[/:](.+?)(\.git)?$/.exec(url)?.[1] ?? /^(?:github:)?([\w-]+\/[\w.-]+)$/.exec(url)?.[1];
    return path ? `https://github.com/${path}` : url.replace(/^git\+/, '');
}
