import type { ButtonProps } from '@mui/material';

import { forwardRef } from 'react';

import {
  Box,
  Chip,
  Stack,
  Button,
  Tooltip,
  Typography,
  IconButton,
  CircularProgress,
} from '@mui/material';

import { Iconify } from '../iconify';
import { ImageContainer } from '../image';
import { BaseUploadField } from './BaseUploadField';

const UploadButton = ({
  onClick,
  disabled,
  isUploading,
  progress,
  docName,
  label,
  buttonColor,
  infoMessage,
  size,
}: {
  onClick: () => void;
  disabled: boolean;
  isUploading: boolean;
  progress: number;
  docName: string;
  label: string;
  buttonColor: string;
  infoMessage?: string;
  size?: ButtonProps['size'];
}) => (
  <Stack direction="row" spacing={1} alignItems="center">
    <Button
      variant="outlined"
      onClick={onClick}
      size={size}
      disabled={disabled}
      startIcon={
        isUploading ? <CircularProgress size={16} /> : <Iconify icon="eva:cloud-upload-fill" />
      }
      sx={{
        borderColor: buttonColor,
        color: buttonColor,
      }}
    >
      {isUploading ? `Uploading... ${Math.round(progress)}%` : docName || label}
    </Button>
    {infoMessage && (
      <Tooltip title={infoMessage}>
        <Box
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 20,
            height: 20,
            bgcolor: 'info.main',
            borderRadius: '50%',
            cursor: 'default',
          }}
        >
          <Iconify icon="eva:info-outline" sx={{ fontSize: 16, color: '#ffffff' }} />
        </Box>
      </Tooltip>
    )}
  </Stack>
);

const FileChip = ({
  onClick,
  onRemove,
  disabled,
  isUploading,
  progress,
  docName,
  label,
  size,
}: {
  onClick: () => void;
  onRemove: () => void;
  disabled: boolean;
  isUploading: boolean;
  progress: number;
  docName: string;
  label: string;
  size?: ButtonProps['size'];
}) => (
  <Stack direction="row" spacing={1}>
    <Chip
      component="button"
      variant="outlined"
      onClick={onClick}
      disabled={disabled || isUploading}
      label={
        <Stack direction="row" spacing={1} alignItems="center">
          {isUploading ? (
            <>
              <CircularProgress size={16} />
              <Typography variant="caption">{`Uploading... ${Math.round(progress)}%`}</Typography>
            </>
          ) : (
            <Typography
              variant="caption"
              sx={{
                maxWidth: 150,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                fontWeight: 500,
              }}
            >
              {docName || label}
            </Typography>
          )}
        </Stack>
      }
      onDelete={isUploading ? undefined : onRemove}
      deleteIcon={
        isUploading ? undefined : (
          <IconButton size={size === 'xLarge' ? 'large' : size}>
            <Iconify icon="solar:close-circle-bold" />
          </IconButton>
        )
      }
      sx={{
        maxWidth: 250,
        cursor: isUploading ? 'default' : 'pointer',
        '&:disabled': {
          opacity: 0.5,
          cursor: 'not-allowed',
        },
      }}
    />
    <IconButton size={size === 'xLarge' ? 'large' : size} onClick={onClick} disabled={disabled}>
      <Iconify icon="solar:pen-bold" width={16} />
    </IconButton>
  </Stack>
);

type DocumentUploadFieldProps = {
  name: string;
  accept?: string;
  maxSize?: number; // in MB
  disabled?: boolean;
  infoMessage?: string;
  label?: string;
  showPreview?: boolean;
  extraActions?: () => void;
  onDelete?: () => void;
  skipS3Upload?: boolean;
  size?: ButtonProps['size'];
};

export const DocumentUploadField = forwardRef<HTMLInputElement, DocumentUploadFieldProps>(
  (
    {
      name,
      accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx,.webp,.heic,.heif',
      maxSize = 10,
      disabled = false,
      infoMessage,
      showPreview,
      label = 'Upload Document',
      extraActions,
      onDelete,
      skipS3Upload = false,
      size,
    },
    ref
  ) => (
    <BaseUploadField
      ref={ref}
      name={name}
      accept={accept}
      maxSize={maxSize}
      disabled={disabled}
      extraActions={extraActions}
      onDelete={onDelete}
      skipS3Upload={skipS3Upload}
    >
      {({
        field,
        fieldState,
        fileUrl,
        docName,
        isUploading,
        progress,
        handleUploadClick,
        handleRemoveFile,
      }) => {
        const hasError = !!fieldState.error;
        const buttonColor = hasError ? 'error.main' : '';

        return (
          <>
            {field.value ? (
              <FileChip
                onClick={handleUploadClick}
                onRemove={handleRemoveFile}
                disabled={disabled}
                isUploading={isUploading}
                progress={progress}
                docName={docName}
                label={label}
                size={size}
              />
            ) : (
              <UploadButton
                onClick={handleUploadClick}
                disabled={disabled || isUploading}
                isUploading={isUploading}
                progress={progress}
                docName={docName}
                label={label}
                buttonColor={buttonColor}
                infoMessage={infoMessage}
                size={size}
              />
            )}
            {showPreview && field.value && fileUrl && <ImageContainer src={fileUrl} alt="image" />}
          </>
        );
      }}
    </BaseUploadField>
  )
);
