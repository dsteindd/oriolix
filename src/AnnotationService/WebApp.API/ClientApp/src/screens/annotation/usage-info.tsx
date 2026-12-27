import {Fragment, useState} from 'react';
import {Button, Modal, Table} from 'react-bootstrap';

const commands: {keys: string[]; note?: string; description: string}[] = [
    {keys: ['alt', 'mouse wheel'], description: 'Pan Time'},
    {keys: ['alt', 'shift', 'mouse wheel'], description: 'Pan Frequency'},
    {keys: ['alt', 'drag'], description: 'Pan Time and Frequency'},
    {keys: ['mouse wheel'], description: 'Zoom Time and Frequency'},
    {keys: ['ctrl', 'mouse wheel'], description: 'Zoom Time'},
    {keys: ['ctrl', 'shift', 'mouse wheel'], description: 'Zoom Frequency'},
    {keys: ['left click'], note: 'with draw tool selected', description: 'Draw Point'},
    {keys: ['p'], description: 'Polygon Draw Tool (only if label selected)'},
    {keys: ['r'], description: 'Rectangle Draw Tool (only if label selected)'},
    {keys: ['l'], description: 'Free Hand Draw Tool (only if label selected)'},
    {keys: ['m'], description: 'Navigation, stops drawing and deleting'},
    {keys: ['right click'], note: 'with draw tool selected', description: 'Accept annotation'},
    {keys: ['enter'], description: 'Accept annotation'},
    {keys: ['esc'], description: 'Discard the current drawing'},
    {keys: ['ctrl', 'z'], description: 'Remove your last annotation'},
    {keys: ['d'], description: 'Delete Mode'},
    {keys: ['left click'], note: 'with delete mode', description: 'Deletes the annotation clicked in'},
    {keys: ['space'], description: 'Play/Resume/Pause Playback of current spectrogram excerpt'},
    {keys: ['←', '→'], note: 'while paused', description: 'Move the playback position'}
];

export function UsageInfo() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <Button
                className="rounded-circle fw-bold fs-2 position-fixed"
                style={{right: 50, bottom: 50, width: 80, height: 80}}
                aria-label="Command descriptions"
                onClick={() => setIsOpen(true)}
            >
                ?
            </Button>
            <Modal show={isOpen} onHide={() => setIsOpen(false)} size="xl">
                <Modal.Header closeButton>
                    <Modal.Title as="h1">Command Descriptions</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Table size="sm" borderless>
                        <tbody>
                            {commands.map(({keys, note, description}) => (
                                <tr key={keys.join() + note}>
                                    <td>
                                        {keys.map((key, index) => (
                                            <Fragment key={key}>
                                                {index > 0 && ' + '}
                                                <kbd>{key}</kbd>
                                            </Fragment>
                                        ))}
                                        {note && ` (${note})`}
                                    </td>
                                    <td>{description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </Modal.Body>
            </Modal>
        </>
    );
}
