import {Undo} from '@mui/icons-material';
import {Box, ButtonBase, Divider, Tooltip} from '@mui/material';
import type {ReactNode} from 'react';
import {type Tool, toolEntries} from './tools';

type ToolRailProps = {
    tool: Tool;
    onToolChange: (tool: Tool) => void;
    /** Missing if there is nothing to undo. */
    onUndo?: () => void;
};

/** At the left of the spectrogram, or above it on small screens. */
export function ToolRail({tool, onToolChange, onUndo}: ToolRailProps) {
    return (
        <Box
            role="toolbar"
            aria-label="Tools"
            sx={{
                display: 'flex',
                flexDirection: {xs: 'row', md: 'column'},
                gap: 0.5,
                p: 0.75,
                bgcolor: 'background.paper',
                borderRadius: 2,
                alignSelf: {md: 'start'}
            }}
        >
            {toolEntries.map(([name, {label, icon, hotkey, hint}]) => (
                <RailButton
                    key={name}
                    label={label}
                    icon={icon}
                    hint={`${hint} (${hotkey.toUpperCase()})`}
                    isPressed={name === tool}
                    onClick={() => onToolChange(name)}
                />
            ))}
            <Divider flexItem orientation="horizontal" sx={{display: {xs: 'none', md: 'block'}}}/>
            <RailButton label="Undo" icon={<Undo/>} hint="Undo your last change (Ctrl + Z)" onClick={onUndo}/>
        </Box>
    );
}

type RailButtonProps = {
    label: string;
    icon: ReactNode;
    hint: string;
    isPressed?: boolean;
    onClick?: () => void;
};

function RailButton({label, icon, hint, isPressed, onClick}: RailButtonProps) {
    return (
        <Tooltip title={hint} placement="right">
            {/* Disabled buttons do not tell the tooltip about the pointer. */}
            <Box component="span" sx={{flex: {xs: 1, md: 'none'}}}>
                <ButtonBase
                    aria-pressed={isPressed}
                    disabled={!onClick}
                    onClick={onClick}
                    sx={{
                        width: {xs: '100%', md: 64},
                        py: 1,
                        flexDirection: 'column',
                        gap: 0.25,
                        borderRadius: 1.5,
                        fontSize: 11,
                        color: isPressed ? 'primary.contrastText' : 'text.secondary',
                        bgcolor: isPressed ? 'primary.main' : 'transparent',
                        '&:hover': {bgcolor: isPressed ? 'primary.main' : 'action.hover'},
                        '&:focus-visible': {outline: 2, outlineColor: 'primary.main', outlineOffset: 2},
                        '&.Mui-disabled': {opacity: 0.35}
                    }}
                >
                    {icon}
                    {label}
                </ButtonBase>
            </Box>
        </Tooltip>
    );
}
