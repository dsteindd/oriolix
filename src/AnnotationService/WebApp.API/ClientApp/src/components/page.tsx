import {Box, Breadcrumbs, Link as MuiLink, Typography} from '@mui/material';
import type {PropsWithChildren, ReactNode} from 'react';
import {Link} from 'react-router';

export type PathEntry = {label: string; to: string};

type PageProps = PropsWithChildren<{
    title: string;
    /** The pages above this one. */
    path?: PathEntry[];
    /** Buttons next to the title. */
    actions?: ReactNode;
}>;

export function Page({title, path = [], actions, children}: PageProps) {
    return (
        <>
            {path.length > 0 && (
                <Breadcrumbs sx={{mb: 0.5, fontSize: 13}}>
                    {path.map(({label, to}) => (
                        <MuiLink key={to} component={Link} to={to} underline="hover" color="textSecondary">
                            {label}
                        </MuiLink>
                    ))}
                </Breadcrumbs>
            )}
            <Box sx={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 2.5}}>
                <Typography variant="h1" sx={{flex: 1, minWidth: 0, overflowWrap: 'anywhere'}}>{title}</Typography>
                {actions}
            </Box>
            {children}
        </>
    );
}
