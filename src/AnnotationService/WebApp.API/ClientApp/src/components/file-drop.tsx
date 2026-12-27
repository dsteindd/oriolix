import {CloudUploadOutlined} from '@mui/icons-material';
import {Box, Typography} from '@mui/material';
import {type DragEvent, useState} from 'react';

type FileDropProps = {
    label: string;
    /** Extensions such as ".wav", separated by commas. Dropped files still have to be checked. */
    accept?: string;
    multiple?: boolean;
    /** What has been chosen, or what is accepted. */
    hint?: string;
    hasError?: boolean;
    disabled?: boolean;
    onFiles: (files: File[]) => void;
    onBlur?: () => void;
};

/** Takes files that are dropped onto it, or opens a dialog to choose them. */
export function FileDrop({
    label, accept, multiple = false, hint, hasError = false, disabled = false, onFiles, onBlur
}: FileDropProps) {
    const [isOver, setIsOver] = useState(false);

    const drag = (event: DragEvent, isDraggedOver: boolean) => {
        event.preventDefault();
        setIsOver(isDraggedOver && !disabled);
    };

    return (
        <Box
            component="label"
            onDragOver={event => drag(event, true)}
            onDragLeave={event => drag(event, false)}
            onDrop={event => {
                drag(event, false);
                const files = [...event.dataTransfer.files];
                if (!disabled && files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
            }}
            sx={{
                position: 'relative', display: 'grid', justifyItems: 'center', gap: 0.5, p: 2.5, textAlign: 'center',
                border: '1.5px dashed', borderRadius: 2, cursor: disabled ? undefined : 'pointer',
                opacity: disabled ? 0.5 : 1,
                borderColor: hasError ? 'error.main' : isOver ? 'primary.main' : 'action.disabled',
                bgcolor: isOver ? 'action.selected' : undefined,
                '&:hover': {borderColor: disabled || hasError ? undefined : 'text.secondary'},
                '&:focus-within': {borderColor: 'primary.main'}
            }}
        >
            <CloudUploadOutlined color={isOver ? 'primary' : 'action'}/>
            <Typography variant="body2" sx={{fontWeight: 600}}>{label}</Typography>
            <Typography variant="caption" color="textSecondary" sx={{overflowWrap: 'anywhere'}}>{hint}</Typography>
            {/* Not hidden completely, so that the keyboard can still reach it. */}
            <input
                type="file"
                aria-label={label}
                accept={accept}
                multiple={multiple}
                disabled={disabled}
                style={{position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none'}}
                onBlur={onBlur}
                onChange={event => {
                    const files = [...event.currentTarget.files ?? []];
                    // Otherwise the same file could not be chosen again.
                    event.currentTarget.value = '';
                    if (files.length > 0) onFiles(files);
                }}
            />
        </Box>
    );
}
