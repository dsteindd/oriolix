/** AudioMoth recorders name their files after the time at which the recording started. */
const audioMothName = /^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})\.(wav|mp3|flac)$/i;

export function recordingStartFromFileName(fileName: string): Date | undefined {
    const match = audioMothName.exec(fileName);
    if (!match) return undefined;

    const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
    return new Date(year, month - 1, day, hour, minute, second);
}

/** Formats local time the way that inputs of the type datetime-local expect it. */
export function toDateTimeInput(date: Date): string {
    const twoDigits = (value: number) => String(value).padStart(2, '0');
    const day = [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join('-');
    const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(twoDigits).join(':');
    return `${day}T${time}`;
}
