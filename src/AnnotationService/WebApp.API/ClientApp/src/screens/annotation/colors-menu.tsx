import {Palette} from '@mui/icons-material';
import {Box, ButtonBase, IconButton, Popover, Slider, Tooltip, Typography} from '@mui/material';
import {useState} from 'react';
import {type ColorMapName, colorMaps, gradientOf, type Levels} from './color-map';

export type ImageColors = {name: ColorMapName; levels: Levels};

type ColorsMenuProps = {
    value: ImageColors;
    onChange: (value: ImageColors) => void;
};

/** Colors and contrast of the spectrogram. */
export function ColorsMenu({value, onChange}: ColorsMenuProps) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    return (
        <>
            <Tooltip title="Colors and contrast">
                <IconButton aria-label="Colors and contrast" onClick={event => setAnchor(event.currentTarget)}>
                    <Palette/>
                </IconButton>
            </Tooltip>
            <Popover
                open={anchor !== null}
                anchorEl={anchor}
                onClose={() => setAnchor(null)}
                anchorOrigin={{vertical: 'bottom', horizontal: 'right'}}
                transformOrigin={{vertical: 'top', horizontal: 'right'}}
            >
                <Box sx={{p: 2, width: 280}}>
                    <Typography variant="subtitle2" gutterBottom>Colors</Typography>
                    {Object.entries(colorMaps).map(([name, {label}]) => (
                        <ButtonBase
                            key={name}
                            aria-pressed={name === value.name}
                            onClick={() => onChange({...value, name: name as ColorMapName})}
                            sx={{
                                display: 'flex', width: '100%', gap: 1.5, p: 0.75, borderRadius: 1, fontSize: 13,
                                justifyContent: 'flex-start',
                                bgcolor: name === value.name ? 'action.selected' : undefined,
                                '&:hover, &:focus-visible': {bgcolor: 'action.hover'}
                            }}
                        >
                            <Box sx={{width: 90, height: 16, borderRadius: 0.5}} style={{background: gradientOf(name as ColorMapName)}}/>
                            {label}
                        </ButtonBase>
                    ))}
                    <Typography variant="subtitle2" sx={{mt: 2}}>Contrast</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Move the left end to hide quiet noise, and the right end to bring out faint sounds.
                    </Typography>
                    <Box sx={{px: 1}}>
                        <Slider
                            size="small"
                            disableSwap
                            min={0}
                            max={255}
                            getAriaLabel={index => (index === 0 ? 'Darkest value' : 'Brightest value')}
                            value={value.levels}
                            onChange={(_, levels) => onChange({...value, levels: levels as Levels})}
                        />
                    </Box>
                </Box>
            </Popover>
        </>
    );
}
