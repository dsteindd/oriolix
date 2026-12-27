import type {PropsWithChildren} from 'react';
import {Container} from 'react-bootstrap';
import {Navigation} from './navigation';

export function Layout({children}: PropsWithChildren) {
    return (
        <>
            <Navigation/>
            <Container>{children}</Container>
        </>
    );
}
