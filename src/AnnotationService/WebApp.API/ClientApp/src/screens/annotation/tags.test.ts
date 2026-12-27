import {expect, it} from 'vitest';
import {placeTags, type Tag} from './tags';

const tag = (id: string, left: number, top: number, isImportant = false): Tag =>
    ({id, text: 'Turdus', isImportant, box: {left, top, right: left + 30, bottom: top + 50}});

it('puts names above, below or into the outline, wherever there is room', () => {
    const [first, second, third] = placeTags([tag('a', 10, 100), tag('b', 20, 100), tag('c', 30, 100)], 500, 300);
    expect([first.y, second.y, third.y]).toEqual([79, 153, 103]);
    expect(placeTags([tag('a', 10, 0)], 500, 300)[0].y).toBe(53);
});

it('leaves out names without room, but not the important one', () => {
    const tags = ['a', 'b', 'c', 'd'].map((id, i) => tag(id, i, 100));
    expect(placeTags(tags, 500, 300).map(({id}) => id)).toEqual(['a', 'b', 'c']);
    expect(placeTags([...tags.slice(0, 3), tag('d', 3, 100, true)], 500, 300).map(({id}) => id)).toContain('d');
});

it('keeps names inside of the picture', () => {
    expect(placeTags([tag('a', -20, 100)], 500, 300)[0].x).toBe(0);
    const [{x, width}] = placeTags([tag('a', 495, 100)], 500, 300);
    expect(x + width).toBe(500);
});
