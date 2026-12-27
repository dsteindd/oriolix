import {Close, HelpOutlined} from '@mui/icons-material';
import {
    Box, Dialog, DialogContent, DialogTitle, IconButton, Tooltip, Typography, useMediaQuery, useTheme
} from '@mui/material';
import {Fragment, useState} from 'react';
import {useHotkeys} from '../../hooks/use-hotkeys';
import {toolEntries} from './tools';

const groups: {title: string; commands: {keys: string[]; description: string}[]}[] = [
    {
        title: 'Move and zoom',
        commands: [
            {keys: ['Drag'], description: 'Move, with the Select tool'},
            {keys: ['Alt', 'Drag'], description: 'Move, with every tool. The middle button works as well'},
            {keys: ['Shift', 'Scroll'], description: 'Move in time'},
            {keys: ['Alt', 'Shift', 'Scroll'], description: 'Move in frequency'},
            {keys: ['Ctrl', 'Scroll'], description: 'Zoom in time'},
            {keys: ['Ctrl', 'Shift', 'Scroll'], description: 'Zoom in frequency'},
            {keys: ['Two fingers'], description: 'Move and zoom on touch screens'},
            {keys: ['+'], description: 'Zoom in'},
            {keys: ['-'], description: 'Zoom out'},
            {keys: ['0'], description: 'Back to the start and all frequencies'},
            {keys: ['N'], description: 'Next recording'},
            {keys: ['B'], description: 'Previous recording'}
        ]
    },
    {
        title: 'Draw',
        commands: [
            ...toolEntries.map(([, {label, hotkey}]) => ({keys: [hotkey.toUpperCase()], description: label})),
            {keys: ['Enter'], description: 'Finish a polygon. A double or right click works as well'},
            {keys: ['Esc'], description: 'Discard the drawing, or deselect'}
        ]
    },
    {
        title: 'Change annotations',
        commands: [
            {keys: ['Click'], description: 'Select, then drag it or its white handles'},
            {keys: [','], description: 'Previous annotation'},
            {keys: ['.'], description: 'Next annotation'},
            {keys: ['Del'], description: 'Delete the selected annotation'},
            {keys: ['Ctrl', 'Z'], description: 'Undo your last change'}
        ]
    },
    {
        title: 'Listen',
        commands: [
            {keys: ['Space'], description: 'Play or pause. The spectrogram follows'},
            {keys: ['E'], description: 'Play only the selected annotation'},
            {keys: ['←'], description: 'Move the playback position back'},
            {keys: ['→'], description: 'Move the playback position forward'}
        ]
    }
];

export function HelpDialog() {
    const [isOpen, setIsOpen] = useState(false);
    const isSmall = useMediaQuery(useTheme().breakpoints.down('md'));
    useHotkeys({'?': () => setIsOpen(true)});

    return (
        <>
            <Tooltip title="Shortcuts (?)">
                <IconButton aria-label="Shortcuts" onClick={() => setIsOpen(true)}><HelpOutlined/></IconButton>
            </Tooltip>
            <Dialog open={isOpen} onClose={() => setIsOpen(false)} maxWidth="md" fullWidth fullScreen={isSmall}>
                <DialogTitle>Shortcuts</DialogTitle>
                <DialogContent>
                    <Box sx={{display: 'grid', gridTemplateColumns: {md: '1fr 1fr'}, columnGap: 5, rowGap: 3}}>
                        {groups.map(({title, commands}) => (
                            <section key={title}>
                                <Typography variant="subtitle2" color="primary" gutterBottom>{title}</Typography>
                                {commands.map(({keys, description}) => (
                                    <Box key={keys.join()} sx={{display: 'flex', gap: 2, py: 0.5}}>
                                        <Box sx={{width: 170, flex: 'none', whiteSpace: 'nowrap', fontSize: 12}}>
                                            {keys.map((key, index) => (
                                                <Fragment key={key}>
                                                    {index > 0 && ' + '}
                                                    <kbd>{key}</kbd>
                                                </Fragment>
                                            ))}
                                        </Box>
                                        <Typography variant="body2">{description}</Typography>
                                    </Box>
                                ))}
                            </section>
                        ))}
                    </Box>
                    <IconButton
                        aria-label="Close"
                        onClick={() => setIsOpen(false)}
                        sx={{position: 'absolute', top: 12, right: 12}}
                    >
                        <Close/>
                    </IconButton>
                </DialogContent>
            </Dialog>
        </>
    );
}
