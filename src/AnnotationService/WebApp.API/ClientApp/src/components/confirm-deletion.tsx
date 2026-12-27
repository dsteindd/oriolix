import {Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle} from '@mui/material';
import {useState} from 'react';

type ConfirmDeletionProps = {
    /** What is deleted, for example "project". */
    kind: string;
    name: string;
    consequence?: string;
    /** The dialog stays open until this has finished. */
    onConfirm: () => Promise<unknown>;
    onClose: () => void;
};

export function ConfirmDeletion({kind, name, consequence, onConfirm, onClose}: ConfirmDeletionProps) {
    const [deleting, setDeleting] = useState(false);

    const confirm = async () => {
        setDeleting(true);
        try {
            await onConfirm();
        } finally {
            onClose();
        }
    };

    return (
        <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>Delete this {kind}?</DialogTitle>
            <DialogContent>
                <DialogContentText sx={{overflowWrap: 'anywhere'}}>
                    <strong>{name}</strong> will be deleted. {consequence}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button color="inherit" onClick={onClose}>Cancel</Button>
                <Button variant="contained" color="error" disabled={deleting} onClick={confirm}>Delete</Button>
            </DialogActions>
        </Dialog>
    );
}
