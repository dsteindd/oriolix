import {useState} from 'react';
import {Button, Modal} from 'react-bootstrap';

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
        <Modal show onHide={onClose}>
            <Modal.Header className="fw-bold">Confirm Deletion</Modal.Header>
            <Modal.Body>
                Are you sure you want to delete the {kind} <u>{name}</u>? <strong>{consequence}</strong>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="danger" disabled={deleting} onClick={confirm}>Confirm Deletion</Button>
                <Button variant="primary" onClick={onClose}>Cancel</Button>
            </Modal.Footer>
        </Modal>
    );
}
