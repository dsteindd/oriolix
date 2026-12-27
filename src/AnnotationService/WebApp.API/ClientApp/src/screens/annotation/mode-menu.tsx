import {Box, Divider, ListItemIcon, ListItemText, Menu, MenuItem} from '@mui/material';
import {type PropsWithChildren, useState} from 'react';
import {MdRestartAlt} from 'react-icons/md';
import {type Mode, modeEntries} from './modes';

type ModeMenuProps = PropsWithChildren<{
    canDraw: boolean;
    onModeChange: (mode: Mode) => void;
    /** Missing if there is nothing to revert. */
    onRevert?: () => void;
}>;

/** Opens on a right click anywhere in its children. */
export function ModeMenu({canDraw, onModeChange, onRevert, children}: ModeMenuProps) {
    const [position, setPosition] = useState<{top: number; left: number}>();
    const close = () => setPosition(undefined);

    return (
        <Box
            onContextMenu={event => {
                event.preventDefault();
                setPosition(position ? undefined : {top: event.clientY - 6, left: event.clientX + 2});
            }}
        >
            {children}
            <Menu open={position !== undefined} onClose={close} anchorReference="anchorPosition" anchorPosition={position}>
                {modeEntries.map(([mode, {label, icon, tool}]) => (
                    <MenuItem
                        key={mode}
                        disabled={tool && !canDraw}
                        onClick={() => {
                            onModeChange(mode);
                            close();
                        }}
                    >
                        <ListItemIcon>{icon}</ListItemIcon>
                        <ListItemText>{label}</ListItemText>
                    </MenuItem>
                ))}
                <Divider/>
                <MenuItem
                    disabled={!onRevert}
                    onClick={() => {
                        onRevert?.();
                        close();
                    }}
                >
                    <ListItemIcon><MdRestartAlt/></ListItemIcon>
                    <ListItemText>Revert Last Annotation</ListItemText>
                </MenuItem>
            </Menu>
        </Box>
    );
}
