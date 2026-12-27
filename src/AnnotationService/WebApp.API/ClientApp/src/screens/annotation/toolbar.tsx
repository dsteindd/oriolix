import {Gradient, GradientOutlined, InvertColors, InvertColorsOff} from '@mui/icons-material';
import {Box, Checkbox, Divider, IconButton, Slider} from '@mui/material';
import type {ReactNode} from 'react';
import {GrPowerReset} from 'react-icons/gr';
import type {ImageSettings} from './image-filter';
import {type Mode, modes} from './modes';

type ToolbarProps = {
    mode: Mode;
    playButton: ReactNode;
    labelSelects: ReactNode;
    onReset: () => void;
    imageSettings: ImageSettings;
    onImageSettingsChange: (settings: ImageSettings) => void;
};

export function Toolbar({
    mode, playButton, labelSelects, onReset, imageSettings, onImageSettingsChange
}: ToolbarProps) {
    const {isInverted, isThresholded, threshold} = imageSettings;
    const change = (settings: Partial<ImageSettings>) => onImageSettingsChange({...imageSettings, ...settings});

    return (
        <Box sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
            mb: 2
        }}>
            {playButton}
            <Box title={modes[mode].label} sx={{textAlign: 'center'}}>
                Tool
                <Divider/>
                <Box sx={{pt: 1}}>{modes[mode].icon}</Box>
            </Box>
            <IconButton size="large" title="Show the first seconds and all frequencies" onClick={onReset}>
                <GrPowerReset/>
            </IconButton>
            <Checkbox
                icon={<InvertColors/>}
                checkedIcon={<InvertColorsOff/>}
                checked={isInverted}
                slotProps={{input: {'aria-label': 'Invert the colors'}}}
                onChange={event => change({isInverted: event.target.checked})}
            />
            {labelSelects}
            <Checkbox
                icon={<Gradient/>}
                checkedIcon={<GradientOutlined/>}
                checked={isThresholded}
                slotProps={{input: {'aria-label': 'Only show the selected pixel range'}}}
                onChange={event => change({isThresholded: event.target.checked})}
            />
            <Slider
                sx={{width: 220, mx: 1}}
                size="small"
                disableSwap
                min={0}
                max={255}
                marks={[{value: 0, label: 0}, {value: 255, label: 255}]}
                valueLabelDisplay="auto"
                getAriaLabel={index => (index === 0 ? 'Darkest pixel' : 'Brightest pixel')}
                value={threshold}
                onChange={(_, value) => change({threshold: value as [number, number]})}
            />
        </Box>
    );
}
