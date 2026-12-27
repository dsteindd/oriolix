export type Box = {left: number; top: number; right: number; bottom: number};

export type Tag = {
    id: string;
    text: string;
    /** The outline that the tag belongs to, in pixels. */
    box: Box;
    /** Shown in any case, for example because it is selected. */
    isImportant: boolean;
};

export type PlacedTag = {id: string; x: number; y: number; width: number};

export const tagHeight = 18;
const maxWidth = 180;
const gap = 3;

/** Finds a free place for the name of every annotation. Names without one are left out instead of covering others. */
export function placeTags(tags: Tag[], width: number, height: number): PlacedTag[] {
    const placed: PlacedTag[] = [];
    const inOrder = tags.toSorted((a, b) => Number(b.isImportant) - Number(a.isImportant) || a.box.left - b.box.left);

    for (const {id, text, box, isImportant} of inOrder) {
        const tagWidth = Math.min(text.length * 7.2 + 12, maxWidth);
        // Stays visible while the start of the annotation is not.
        const x = Math.max(0, Math.min(Math.max(box.left, 0), width - tagWidth));
        const rows = [box.top - tagHeight - gap, box.bottom + gap, Math.max(box.top, 0) + gap]
            .filter(y => y >= 0 && y + tagHeight <= height);
        const y = rows.find(row => placed.every(other =>
            x + tagWidth <= other.x || other.x + other.width <= x || Math.abs(other.y - row) >= tagHeight));

        if (y !== undefined) placed.push({id, x, y, width: tagWidth});
        else if (isImportant) placed.push({id, x, y: rows[0] ?? 0, width: tagWidth});
    }
    return placed;
}
