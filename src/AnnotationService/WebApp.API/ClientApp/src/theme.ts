import {createTheme} from '@mui/material';

/** Dark, so that a spectrogram is the brightest thing on the screen. The account pages repeat it in site.css. */
export const theme = createTheme({
    palette: {
        mode: 'dark',
        primary: {main: '#f5b82e'},
        background: {default: '#0c111b', paper: '#161d2b'},
        divider: 'rgba(255, 255, 255, 0.1)'
    },
    shape: {borderRadius: 8},
    typography: {
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif',
        fontSize: 13,
        h1: {fontSize: 24, fontWeight: 600},
        h2: {fontSize: 17, fontWeight: 600},
        button: {textTransform: 'none', fontWeight: 600}
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                a: {color: '#f5b82e'},
                kbd: {
                    padding: '2px 6px', borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.1)', fontSize: '0.9em'
                }
            }
        },
        MuiButton: {defaultProps: {disableElevation: true}},
        MuiPaper: {styleOverrides: {root: {backgroundImage: 'none'}}},
        MuiTextField: {defaultProps: {size: 'small', fullWidth: true}},
        MuiTooltip: {defaultProps: {enterDelay: 400}}
    }
});
