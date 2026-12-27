/// <reference types="vite/client" />

declare module 'virtual:licenses' {
    const licenses: {name: string; version: string; license?: string; url?: string}[];
    export default licenses;
}
