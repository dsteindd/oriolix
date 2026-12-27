import {
    AccountBox, AccountCircle, Check, Copyright, DarkMode, LightMode, Logout, Menu as MenuIcon, SettingsBrightness
} from '@mui/icons-material';
import {
    Box, Button, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem,
    Typography, useColorScheme
} from '@mui/material';
import {useState} from 'react';
import {Link, NavLink} from 'react-router';
import {useGetSessionQuery, useLogoutMutation} from '../../services/api';
import {accountPages} from '../../services/urls';
import {features} from '../../settings';
import {navigateTo} from '../../utils/browser';
import {useReportErrors} from '../error-toast';

export function Navigation() {
    const {data: user} = useGetSessionQuery();
    const [isOpen, setIsOpen] = useState(false);

    const pages = [
        {label: 'Projects', path: '/projects', visible: user},
        {label: 'Label Sets', path: '/label-sets', visible: user},
        {label: 'Networks', path: '/networks', visible: user && features.classification},
        {label: 'Users', path: '/users', visible: user?.isAdmin},
        {label: 'Status', path: '/status', visible: user?.isAdmin}
    ].filter(page => page.visible);

    return (
        <Box
            component="nav"
            aria-label="Main"
            sx={{
                display: 'flex', alignItems: 'center', gap: 0.5, px: 1.5, height: 52, flex: 'none',
                bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider'
            }}
        >
            {pages.length > 0 && (
                <IconButton aria-label="Pages" onClick={() => setIsOpen(true)} sx={{display: {sm: 'none'}}}>
                    <MenuIcon/>
                </IconButton>
            )}
            <Typography
                component={Link}
                to="/"
                sx={{px: 1, mr: 1, fontSize: 18, fontWeight: 700, color: 'primary.main', textDecoration: 'none'}}
            >
                Oriolix
            </Typography>
            {pages.map(({label, path}) => (
                <Button
                    key={path}
                    component={NavLink}
                    to={path}
                    color="inherit"
                    sx={{
                        display: {xs: 'none', sm: 'inline-flex'}, color: 'text.secondary',
                        '&.active': {color: 'text.primary', bgcolor: 'action.selected'}
                    }}
                >
                    {label}
                </Button>
            ))}
            <Box sx={{flex: 1}}/>
            {user && <AccountMenu userName={user.name}/>}
            {user === null && (
                <>
                    <Button color="inherit" href={accountPages.register}>Register</Button>
                    <Button color="inherit" href={accountPages.login('/')}>Login</Button>
                </>
            )}
            <Drawer open={isOpen} onClose={() => setIsOpen(false)}>
                <List sx={{width: 240}} onClick={() => setIsOpen(false)}>
                    {pages.map(({label, path}) => (
                        <ListItemButton
                            key={path}
                            component={NavLink}
                            to={path}
                            sx={{'&.active': {bgcolor: 'action.selected'}}}
                        >
                            <ListItemText primary={label}/>
                        </ListItemButton>
                    ))}
                </List>
            </Drawer>
        </Box>
    );
}

const colorModes = [
    {mode: 'light', label: 'Light', icon: <LightMode/>},
    {mode: 'dark', label: 'Dark', icon: <DarkMode/>},
    {mode: 'system', label: 'Same as device', icon: <SettingsBrightness/>}
] as const;

function AccountMenu({userName}: {userName: string}) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const {mode: currentMode, setMode} = useColorScheme();
    const [logout] = useLogoutMutation();
    const reportErrors = useReportErrors();
    const close = () => setAnchor(null);

    const handleLogout = async () => {
        // Loading the application again also discards everything that was cached for the user.
        if (await reportErrors(logout().unwrap())) navigateTo('/');
    };

    return (
        <>
            <IconButton aria-label="Account" onClick={event => setAnchor(event.currentTarget)}>
                <AccountCircle/>
            </IconButton>
            <Menu anchorEl={anchor} open={anchor !== null} onClose={close} onClick={close}>
                <Typography variant="body2" color="textSecondary" sx={{px: 2, pb: 1}}>Hello {userName}</Typography>
                <MenuItem component="a" href={accountPages.profile}>
                    <ListItemIcon><AccountBox/></ListItemIcon>
                    <ListItemText primary="Profile"/>
                </MenuItem>
                <MenuItem component={Link} to="/licenses">
                    <ListItemIcon><Copyright/></ListItemIcon>
                    <ListItemText primary="Licenses"/>
                </MenuItem>
                <Divider/>
                {colorModes.map(({mode, label, icon}) => (
                    <MenuItem
                        key={mode}
                        role="menuitemradio"
                        aria-checked={mode === currentMode}
                        onClick={() => setMode(mode)}
                    >
                        <ListItemIcon>{icon}</ListItemIcon>
                        <ListItemText primary={label}/>
                        {mode === currentMode && <Check fontSize="small" sx={{ml: 2}}/>}
                    </MenuItem>
                ))}
                <Divider/>
                <MenuItem onClick={handleLogout}>
                    <ListItemIcon><Logout/></ListItemIcon>
                    <ListItemText primary="Logout"/>
                </MenuItem>
            </Menu>
        </>
    );
}
