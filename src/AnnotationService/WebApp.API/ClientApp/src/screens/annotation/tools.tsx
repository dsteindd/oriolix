import {Crop54, Gesture, NearMe, Polyline} from '@mui/icons-material';
import type {ReactNode} from 'react';
import type {DrawingTool} from './drawing';

/** What the pointer does in the spectrogram. */
export type Tool = DrawingTool | 'select';

type ToolDescription = {
    label: string;
    icon: ReactNode;
    hotkey: string;
    hint: string;
};

export const tools: Record<Tool, ToolDescription> = {
    select: {
        label: 'Select',
        icon: <NearMe sx={{transform: 'scaleX(-1)'}}/>,
        hotkey: 'v',
        hint: 'Drag to move through the recording. Click an annotation to change it.'
    },
    rectangle: {label: 'Box', icon: <Crop54/>, hotkey: 'r', hint: 'Drag a box around a sound.'},
    lasso: {label: 'Freehand', icon: <Gesture/>, hotkey: 'l', hint: 'Draw around a sound without letting go.'},
    polygon: {
        label: 'Polygon',
        icon: <Polyline/>,
        hotkey: 'p',
        hint: 'Click from corner to corner, and on the first one to finish.'
    }
};

export const toolEntries = Object.entries(tools) as [Tool, ToolDescription][];
