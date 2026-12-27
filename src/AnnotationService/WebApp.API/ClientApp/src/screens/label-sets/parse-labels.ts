import type {LabelNames} from '../../models/label-set';

/** Reads one label per line: its name and optionally, after a comma, its alternative name. */
export function parseLabels(text: string): LabelNames[] {
    return text
        .split(/\r?\n/)
        .map(line => {
            const [name, altName = ''] = line.split(',').map(part => part.trim());
            return {name, altName};
        })
        .filter(label => label.name !== '');
}
