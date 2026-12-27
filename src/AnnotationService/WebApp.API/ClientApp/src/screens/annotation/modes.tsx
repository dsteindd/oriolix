import {CenterFocusStrong, Crop54, Delete, Gesture, Polyline} from '@mui/icons-material';
import type {ReactNode} from 'react';
import type {DrawingTool} from './drawing';

/** What the pointer does in the spectrogram. */
export type Mode = DrawingTool | 'navigate' | 'delete';

type ModeDescription = {
    label: string;
    icon: ReactNode;
    hotkey: string;
    /** Drawing needs a label for the new annotation. */
    tool?: DrawingTool;
};

export const modes: Record<Mode, ModeDescription> = {
    rectangle: {label: 'Bounding Box', icon: <Crop54/>, hotkey: 'r', tool: 'rectangle'},
    lasso: {label: 'Shape', icon: <Gesture/>, hotkey: 'l', tool: 'lasso'},
    polygon: {label: 'Polygon', icon: <Polyline/>, hotkey: 'p', tool: 'polygon'},
    navigate: {label: 'Navigation', icon: <CenterFocusStrong/>, hotkey: 'm'},
    delete: {label: 'Delete Mode', icon: <Delete/>, hotkey: 'd'}
};

export const modeEntries = Object.entries(modes) as [Mode, ModeDescription][];
