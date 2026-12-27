export function formatSeconds(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = `${(seconds - minutes * 60).toFixed(2)}s`;
    return minutes === 0 ? rest : `${minutes}min ${rest}`;
}

export function formatFrequency(hertz: number): string {
    return `${(hertz / 1000).toFixed(3)}kHz`;
}
