import {useMemo} from 'react';
import {useNavigate, useSearchParams} from 'react-router';
import {arrange} from '../../components/listing';
import type {AudioFile} from '../../models/audio-file';
import {useGetFilesQuery} from '../../services/api';
import {fileListing} from '../files/file-listing';

export type Neighbour = {name: string; open: () => void};

/** The recordings before and after this one, in the order of the list from which it was opened. */
export function useNeighbours({id, projectId}: AudioFile) {
    const {data: files} = useGetFilesQuery(projectId);
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const search = params.size > 0 ? `?${params}` : '';

    const ready = useMemo(
        () => arrange(files ?? [], fileListing, params).filter(({status}) => status === 'Ready'),
        [files, params]
    );
    const index = ready.findIndex(file => file.id === id);
    const at = (position: number): Neighbour | undefined => {
        const file = index < 0 ? undefined : ready[position];
        return file && {
            name: file.name,
            open: () => void navigate(`/projects/${projectId}/files/${file.id}${search}`)
        };
    };

    return {
        listPath: `/projects/${projectId}/files${search}`,
        place: index < 0 ? undefined : `${index + 1} of ${ready.length}`,
        previous: at(index - 1),
        next: at(index + 1)
    };
}
