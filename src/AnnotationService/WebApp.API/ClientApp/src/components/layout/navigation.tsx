import {AccountBox, Copyright, Logout} from '@mui/icons-material';
import {Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText} from '@mui/material';
import {useState} from 'react';
import {Container, Nav, Navbar} from 'react-bootstrap';
import {Link, NavLink} from 'react-router';
import {useGetSessionQuery, useLogoutMutation} from '../../services/api';
import {accountPages} from '../../services/urls';
import {features} from '../../settings';
import {navigateTo} from '../../utils/browser';
import {useReportErrors} from '../error-toast';

export function Navigation({isFullWidth = false}: {isFullWidth?: boolean}) {
    const {data: user} = useGetSessionQuery();
    const [expanded, setExpanded] = useState(false);

    const pages = [
        {label: 'Users', path: '/users', visible: user?.isAdmin},
        {label: 'Status', path: '/status', visible: user?.isAdmin},
        {label: 'Projects', path: '/projects', visible: user},
        {label: 'Label Sets', path: '/label-sets', visible: user},
        {label: 'Networks', path: '/networks', visible: user && features.classification}
    ];

    return (
        <Navbar
            className={isFullWidth ? 'navigation' : 'navigation mb-3'}
            data-bs-theme="dark"
            expand="sm"
            expanded={expanded}
            onToggle={setExpanded}
            onSelect={() => setExpanded(false)}
        >
            <Container fluid={isFullWidth}>
                <Navbar.Brand as={Link} to="/">Oriolix</Navbar.Brand>
                <Navbar.Toggle aria-controls="navigation"/>
                <Navbar.Collapse id="navigation">
                    <Nav className="me-auto">
                        {pages.filter(page => page.visible).map(({label, path}) => (
                            <Nav.Link key={path} as={NavLink} to={path} eventKey={path}>{label}</Nav.Link>
                        ))}
                    </Nav>
                    {user && <AccountMenu userName={user.name}/>}
                    {user === null && (
                        <Nav>
                            <Nav.Link href={accountPages.register}>Register</Nav.Link>
                            <Nav.Link href={accountPages.login('/')}>Login</Nav.Link>
                        </Nav>
                    )}
                </Navbar.Collapse>
            </Container>
        </Navbar>
    );
}

function AccountMenu({userName}: {userName: string}) {
    const [open, setOpen] = useState(false);
    const [logout] = useLogoutMutation();
    const reportErrors = useReportErrors();

    const handleLogout = async () => {
        // Loading the application again also discards everything that was cached for the user.
        if (await reportErrors(logout().unwrap())) navigateTo('/');
    };

    return (
        <>
            <button type="button" className="btn" aria-label="Account" onClick={() => setOpen(true)}>
                <span className="navbar-toggler-icon"/>
            </button>
            <Drawer anchor="left" open={open} onClose={() => setOpen(false)}>
                <Box sx={{width: 250}} onClick={() => setOpen(false)}>
                    <List subheader={<Box sx={{p: 2}}>Hello {userName}</Box>}>
                        <ListItemButton component={Link} to="/licenses">
                            <ListItemIcon><Copyright/></ListItemIcon>
                            <ListItemText primary="Licenses"/>
                        </ListItemButton>
                        <ListItemButton component="a" href={accountPages.profile}>
                            <ListItemIcon><AccountBox/></ListItemIcon>
                            <ListItemText primary="Profile"/>
                        </ListItemButton>
                        <ListItemButton onClick={handleLogout}>
                            <ListItemIcon><Logout/></ListItemIcon>
                            <ListItemText primary="Logout"/>
                        </ListItemButton>
                    </List>
                </Box>
            </Drawer>
        </>
    );
}
