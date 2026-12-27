import type {ReactNode} from 'react';
import {Button} from 'react-bootstrap';
import {useNavigate} from 'react-router';
import {QueryResult} from './query-result';

type OverviewProps<T> = {
    query: {data?: T[]; error?: unknown};
    addLabel: string;
    addPath: string;
    emptyText: string;
    children: (items: T[]) => ReactNode;
};

/** A page that lists things of one kind and leads to a form that adds another one. */
export function Overview<T>({query, addLabel, addPath, emptyText, children}: OverviewProps<T>) {
    const navigate = useNavigate();

    return (
        <QueryResult query={query}>
            {items =>
                items.length === 0 ? (
                    <div className="d-flex flex-column align-items-center">
                        <p>{emptyText}</p>
                        <Button onClick={() => navigate(addPath)}>Ok, let's add one</Button>
                    </div>
                ) : (
                    <>
                        <div className="d-flex justify-content-end">
                            <Button variant="success" onClick={() => navigate(addPath)}>{addLabel}</Button>
                        </div>
                        {children(items)}
                    </>
                )
            }
        </QueryResult>
    );
}
