import {createTheme} from '@mui/material';

/** Dark, so that the spectrogram is the brightest thing on the screen. */
export const workspaceTheme = createTheme({
    palette: {
        mode: 'dark',
        primary: {main: '#f5b82e'},
        background: {default: '#0c111b', paper: '#161d2b'},
        divider: 'rgba(255, 255, 255, 0.1)'
    },
    shape: {borderRadius: 8},
    typography: {fontFamily: 'inherit', fontSize: 13},
    components: {
        MuiPaper: {styleOverrides: {root: {backgroundImage: 'none'}}},
        MuiTooltip: {defaultProps: {enterDelay: 400}}
    }
});

// Readable on all color maps, together with the dark line around them.
const labelColors = ['#5ad1ff', '#ff86c8', '#7df09a', '#c3a6ff', '#ff9a76', '#f7f06d', '#59e8d5', '#ffffff'];
const unknownLabelColor = '#d5dbe6';

/** The same label always gets the same color. Labels that have been removed from the project share one. */
export function labelColor(index: number): string {
    return index < 0 ? unknownLabelColor : labelColors[index % labelColors.length];
}
