import {useEffect} from 'react';
import {Outlet, useLocation} from 'react-router';
import {useGetSessionQuery} from '../services/api';
import {accountPages} from '../services/urls';
import {navigateTo} from '../utils/browser';
import {QueryResult} from './query-result';

/** Shows its child routes to signed-in users and sends everybody else to the login page. */
export function ProtectedRoute({adminOnly = false}: {adminOnly?: boolean}) {
    const session = useGetSessionQuery();

    return (
        <QueryResult query={session}>
            {user => {
                if (!user) return <RedirectToLogin/>;
                if (adminOnly && !user.isAdmin) return <p>You are not allowed to view this page!</p>;
                return <Outlet/>;
            }}
        </QueryResult>
    );
}

function RedirectToLogin() {
    const {pathname, search} = useLocation();

    // The login page is rendered by the backend, so the router cannot open it.
    useEffect(() => navigateTo(accountPages.login(pathname + search)), [pathname, search]);
    return null;
}
