import {createTheme} from '@mui/material';

/**
 * The account pages repeat these colors in site.css. Both read the chosen one from the same place in the browser and
 * tell it with the same attribute, which is the one of Bootstrap. See color-mode.js.
 */
export const theme = createTheme({
    cssVariables: {colorSchemeSelector: 'data-bs-theme'},
    colorSchemes: {
        light: {
            palette: {
                primary: {main: '#274275'},
                background: {default: '#f2f4f8', paper: '#ffffff'},
                divider: 'rgba(12, 17, 27, 0.12)'
            }
        },
        // Here a spectrogram is the brightest thing on the screen.
        dark: {
            palette: {
                primary: {main: '#f5b82e'},
                background: {default: '#0c111b', paper: '#161d2b'},
                divider: 'rgba(255, 255, 255, 0.1)'
            }
        }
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
                a: {color: 'var(--mui-palette-primary-main)'},
                kbd: {
                    padding: '2px 6px', borderRadius: 4, backgroundColor: 'var(--mui-palette-action-selected)',
                    color: 'inherit', fontSize: '0.9em'
                }
            }
        },
        MuiButton: {defaultProps: {disableElevation: true}},
        MuiPaper: {styleOverrides: {root: {backgroundImage: 'none'}}},
        MuiTextField: {defaultProps: {size: 'small', fullWidth: true}},
        MuiTooltip: {defaultProps: {enterDelay: 400}}
    }
});
