import {describe, expect, it} from 'vitest';
import {type DrawingAction, drawingReducer, type DrawingTool, emptyDrawing, finish, preview} from './drawing';

const at = (time: number, frequency: number) => ({time, frequency});
const run = (tool: DrawingTool, ...actions: DrawingAction[]) =>
    actions.reduce((drawing, action) => drawingReducer(tool, drawing, action), emptyDrawing);
const click = (time: number, frequency: number): DrawingAction => ({type: 'click', point: at(time, frequency)});
const move = (time: number, frequency: number): DrawingAction => ({type: 'move', point: at(time, frequency)});

describe('drawing', () => {
    it('makes a rectangle out of two opposite corners', () => {
        const drawing = run('rectangle', click(3, 100), click(1, 500), click(9, 9));
        expect(finish('rectangle', drawing)).toEqual([at(1, 100), at(1, 500), at(3, 500), at(3, 100)]);
    });

    it('previews a rectangle up to the pointer', () => {
        const drawing = run('rectangle', click(1, 100), move(2, 200));
        expect(finish('rectangle', drawing)).toBeUndefined();
        expect(preview('rectangle', drawing).outline).toHaveLength(4);
        expect(preview('rectangle', emptyDrawing).outline).toEqual([]);
    });

    it('needs three clicks for a polygon', () => {
        const line = run('polygon', click(1, 1), click(2, 2));
        expect(finish('polygon', line)).toBeUndefined();
        expect(finish('polygon', drawingReducer('polygon', line, click(3, 1)))).toHaveLength(3);
    });

    it('collects lasso points only while the pointer is pressed', () => {
        const drawing = run(
            'lasso',
            move(0, 0),
            {type: 'press', point: at(1, 1)}, move(2, 2), move(3, 2), move(3, 1),
            {type: 'release', point: at(3, 1)}, move(9, 9), click(9, 9)
        );
        expect(finish('lasso', drawing)).toEqual([at(1, 1), at(2, 2), at(3, 2), at(3, 1)]);
    });
});
