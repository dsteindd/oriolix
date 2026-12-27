import {describe, expect, it} from 'vitest';
import {type DrawingAction, drawingReducer, type DrawingTool, emptyDrawing, finish, preview} from './drawing';

const at = (time: number, frequency: number) => ({time, frequency});
const action = (type: 'press' | 'move' | 'release') =>
    (time: number, frequency: number): DrawingAction => ({type, point: at(time, frequency)});
const [press, move, release] = [action('press'), action('move'), action('release')];
const run = (tool: DrawingTool, ...actions: DrawingAction[]) =>
    actions.reduce((drawing, next) => drawingReducer(tool, drawing, next), emptyDrawing);

describe('drawing', () => {
    it('drags a rectangle from one corner to the opposite one', () => {
        const drawing = run('rectangle', move(9, 9), press(3, 100), move(2, 200), move(1, 500), release(1, 500), move(9, 9));
        expect(finish('rectangle', drawing)).toEqual([at(1, 100), at(1, 500), at(3, 500), at(3, 100)]);
        expect(preview('rectangle', drawing)).toHaveLength(4);
    });

    it('does not make a rectangle out of a click', () => {
        const drawing = run('rectangle', press(1, 1), release(1, 1));
        expect(finish('rectangle', drawing)).toBeUndefined();
        expect(preview('rectangle', drawing)).toEqual([]);
    });

    it('adds a corner to a polygon with every click', () => {
        const line = run('polygon', move(0, 0), press(1, 1), release(1, 1), move(2, 2), press(2, 2), release(2, 2));
        expect(finish('polygon', line)).toBeUndefined();
        const next = drawingReducer('polygon', line, move(3, 1));
        expect(preview('polygon', next)).toEqual([at(1, 1), at(2, 2), at(3, 1)]);
        expect(finish('polygon', drawingReducer('polygon', next, press(3, 1)))).toHaveLength(3);
    });

    it('collects lasso points only while the pointer is pressed', () => {
        const drawing = run('lasso', move(0, 0), press(1, 1), move(2, 2), move(3, 2), release(3, 2), move(9, 9));
        expect(finish('lasso', drawing)).toEqual([at(1, 1), at(2, 2), at(3, 2)]);
    });

    it('takes back what the first of two fingers drew', () => {
        const line = run('polygon', press(1, 1), release(1, 1), press(2, 2));
        expect(drawingReducer('polygon', line, {type: 'retract'}).vertices).toEqual([at(1, 1)]);
        expect(run('polygon', press(1, 1), release(1, 1), {type: 'retract'}).vertices).toEqual([at(1, 1)]);
        expect(run('lasso', press(1, 1), move(2, 2), {type: 'retract'})).toEqual(emptyDrawing);
    });

    it('can be discarded', () => {
        expect(run('polygon', press(1, 1), {type: 'reset'})).toEqual(emptyDrawing);
    });
});
