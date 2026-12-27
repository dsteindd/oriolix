import {Add, ArrowBack, FitScreen, Pause, PlayArrow, Remove} from '@mui/icons-material';
import {Box, IconButton, Tooltip, Typography} from '@mui/material';
import type {ReactNode} from 'react';
import {Link} from 'react-router';
import type {Axes} from './viewport';

type ControlBarProps = {
    title: string;
    backTo: string;
    isPlaying: boolean;
    onPlay: () => void;
    onZoom: (axis: Axes, direction: 1 | -1) => void;
    onReset: () => void;
    /** The labels for new annotations. */
    labels: ReactNode;
    /** Buttons that come with their own menu or dialog. */
    menus: ReactNode;
};

export function ControlBar({
    title, backTo, isPlaying, onPlay, onZoom, onReset, labels, menus
}: ControlBarProps) {
    return (
        <Box sx={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 1}}>
            <Box sx={{display: 'flex', alignItems: 'center', minWidth: 0, flex: {xs: '1 1 100%', lg: '0 1 auto'}}}>
                <Tooltip title="All files of the project">
                    <IconButton component={Link} to={backTo} aria-label="Back to the files"><ArrowBack/></IconButton>
                </Tooltip>
                <Typography component="h1" noWrap title={title} sx={{fontSize: 16, fontWeight: 600, m: 0}}>
                    {title}
                </Typography>
            </Box>
            <Box sx={{display: 'flex', gap: 1, flex: '1 1 300px', maxWidth: 520}}>{labels}</Box>
            <Box sx={{display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexWrap: 'wrap'}}>
                <Tooltip title={`${isPlaying ? 'Pause' : 'Play'} (Space)`}>
                    <IconButton
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        onClick={onPlay}
                        sx={{
                            bgcolor: 'primary.main', color: 'primary.contrastText',
                            '&:hover': {bgcolor: 'primary.light'}
                        }}
                    >
                        {isPlaying ? <Pause/> : <PlayArrow/>}
                    </IconButton>
                </Tooltip>
                <ZoomButtons label="Time" onZoom={direction => onZoom('time', direction)}/>
                <ZoomButtons label="Frequency" onZoom={direction => onZoom('frequency', direction)}/>
                <Tooltip title="Back to the start and all frequencies (0)">
                    <IconButton aria-label="Reset the view" onClick={onReset}><FitScreen/></IconButton>
                </Tooltip>
                {menus}
            </Box>
        </Box>
    );
}

function ZoomButtons({label, onZoom}: {label: string; onZoom: (direction: 1 | -1) => void}) {
    const name = label.toLowerCase();
    return (
        <Box
            sx={{
                display: 'flex', alignItems: 'center', bgcolor: 'background.paper', borderRadius: 5, fontSize: 12,
                color: 'text.secondary'
            }}
        >
            <IconButton size="small" aria-label={`Zoom out in ${name}`} onClick={() => onZoom(-1)}>
                <Remove fontSize="small"/>
            </IconButton>
            {label}
            <IconButton size="small" aria-label={`Zoom in in ${name}`} onClick={() => onZoom(1)}>
                <Add fontSize="small"/>
            </IconButton>
        </Box>
    );
}
