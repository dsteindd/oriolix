import {Box, Container} from '@mui/material';
import type {PropsWithChildren} from 'react';
import {useMatch} from 'react-router';
import {Navigation} from './navigation';

export function Layout({children}: PropsWithChildren) {
    const isWorkspace = useMatch('/projects/:projectId/files/:fileId') !== null;

    // Uses the whole window. On small screens the page is longer than that.
    if (isWorkspace) {
        return (
            <Box sx={{display: 'flex', flexDirection: 'column', minHeight: '100dvh', height: {md: '100dvh'}}}>
                <Navigation/>
                {children}
            </Box>
        );
    }
    return (
        <>
            <Navigation/>
            <Container component="main" maxWidth="md" sx={{py: 3}}>{children}</Container>
        </>
    );
}
