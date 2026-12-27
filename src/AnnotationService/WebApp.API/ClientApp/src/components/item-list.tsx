import {
    Avatar, Divider, IconButton, LinearProgress, List, ListItem, ListItemAvatar, ListItemButton, ListItemIcon,
    ListItemText, Menu, MenuItem, Paper
} from '@mui/material';
import {type PropsWithChildren, type ReactNode, useState} from 'react';
import {MdMoreVert} from 'react-icons/md';

export function ItemList({children}: PropsWithChildren) {
    return (
        <Paper elevation={0} sx={{overflow: 'hidden', '& li[role=separator]:last-of-type': {display: 'none'}}}>
            <List disablePadding>{children}</List>
        </Paper>
    );
}

type ItemProps = {
    icon: ReactNode;
    primary: string;
    secondary?: string;
    /** Without it the item cannot be clicked. */
    onClick?: () => void;
    disabled?: boolean;
    /** Shows that something is being done with the item. */
    busy?: boolean;
    /** Controls at the end of the item, usually an ItemMenu. */
    action?: ReactNode;
};

export function Item({icon, primary, secondary, onClick, disabled, busy, action}: ItemProps) {
    const content = (
        <>
            <ListItemAvatar>
                <Avatar sx={{width: 36, height: 36, bgcolor: 'action.selected', color: 'primary.main'}}>{icon}</Avatar>
            </ListItemAvatar>
            <ListItemText primary={primary} secondary={secondary} sx={{overflowWrap: 'anywhere'}}/>
        </>
    );

    return (
        <>
            <ListItem disablePadding={onClick !== undefined} secondaryAction={action}>
                {onClick
                    ? <ListItemButton disabled={disabled} onClick={onClick}>{content}</ListItemButton>
                    : content}
            </ListItem>
            {busy && <LinearProgress aria-label={`${primary} is being processed`}/>}
            <Divider component="li" role="separator"/>
        </>
    );
}

export type MenuEntry = {
    label: string;
    icon: ReactNode;
    disabled?: boolean;
} & ({onClick: () => void} | {downloadUrl: string});

type ItemMenuProps = {
    label: string;
    entries: MenuEntry[];
    disabled?: boolean;
};

export function ItemMenu({label, entries, disabled}: ItemMenuProps) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const close = () => setAnchor(null);

    return (
        <>
            <IconButton
                edge="end"
                aria-label={label}
                disabled={disabled}
                onClick={event => setAnchor(event.currentTarget)}
            >
                <MdMoreVert/>
            </IconButton>
            <Menu anchorEl={anchor} open={anchor !== null} onClose={close}>
                {entries.map(entry => {
                    const content = [
                        <ListItemIcon key="icon">{entry.icon}</ListItemIcon>,
                        <ListItemText key="label">{entry.label}</ListItemText>
                    ];

                    // The browser streams downloads to disk, so large recordings do not have to fit into memory.
                    return 'downloadUrl' in entry ? (
                        <MenuItem
                            key={entry.label}
                            component="a"
                            href={entry.downloadUrl}
                            disabled={entry.disabled}
                            onClick={close}
                        >
                            {content}
                        </MenuItem>
                    ) : (
                        <MenuItem
                            key={entry.label}
                            disabled={entry.disabled}
                            onClick={() => {
                                close();
                                entry.onClick();
                            }}
                        >
                            {content}
                        </MenuItem>
                    );
                })}
            </Menu>
        </>
    );
}
