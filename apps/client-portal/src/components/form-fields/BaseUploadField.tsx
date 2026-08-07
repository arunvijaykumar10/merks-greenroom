import { useController } from 'react-hook-form';
import { useRef, useState, forwardRef } from 'react';

import { Box, Typography } from '@mui/material';

import { getImageUrl } from 'src/utils/s3uploads';

import { useS3Upload } from 'src/hooks';

import { toast } from 'src/components/snackbar';

export const validateFile = (file: File, accept: string, maxSize: number) => {
  if (file.size > maxSize * 1024 * 1024) {
    return { isValid: false, error: 'File size exceeds limit' };
  }

  const allowedTypes = new Set(accept.split(',').map((ext) => ext.trim().toLowerCase()));
  const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
  const fileType = file.type.toLowerCase();
  const isValidType = allowedTypes.has(fileExt) || allowedTypes.has(fileType);

  if (!isValidType) {
    return { isValid: false, error: 'Invalid file type' };
  }

  return { isValid: true };
};

export const getFileUrl = (fieldValue: string | File, fileName: string | null) => {
  if (fieldValue instanceof File) {
    return URL.createObjectURL(fieldValue);
  }
  if (fieldValue?.includes('active_storage')) {
    return fieldValue;
  }
  return getImageUrl({ signedId: fieldValue || '', fileName: fileName || 'file' });
};

export const getDocumentName = (fileUrl: string) => fileUrl.split('/').at(-1) || '';

type BaseUploadFieldProps = {
  name: string;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
  extraActions?: () => void;
  onDelete?: () => void;
  skipS3Upload?: boolean;
  errorMessage?: string;
  children: (props: {
    field: any;
    fieldState: any;
    fileUrl: string;
    docName: string;
    fileName: string | null;
    isUploading: boolean;
    progress: number;
    handleUploadClick: () => void;
    handleRemoveFile: () => void;
  }) => React.ReactNode;
};

export const BaseUploadField = forwardRef<HTMLInputElement, BaseUploadFieldProps>(
  (
    {
      name,
      accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx,.heic,.heif,.webp',
      maxSize = 10,
      disabled = false,
      extraActions,
      onDelete,
      skipS3Upload = false,
      errorMessage,
      children,
    },
    ref
  ) => {
    const { field, fieldState } = useController({ name });
    const [fileName, setFileName] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = ref || fileInputRef;
    const hasError = !!fieldState.error;
    const { uploadFile, progress, status } = useS3Upload();

    const isUploading = !skipS3Upload && status === 'uploading' && progress > 0;

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const validation = validateFile(file, accept, maxSize);
      if (!validation.isValid) {
        event.target.value = '';
        field.onChange(null);
        if (validation.error === 'Invalid file type') {
          toast.error(validation.error);
        }
        return;
      }

      setFileName(file.name);

      if (skipS3Upload) {
        field.onChange(file);
      } else {
        const result = await uploadFile(file);
        field.onChange(result.key);
      }

      extraActions?.();
    };

    const handleUploadClick = () => {
      (inputRef as React.RefObject<HTMLInputElement>).current?.click();
    };

    const handleRemoveFile = () => {
      field.onChange(null);
      if ((inputRef as React.RefObject<HTMLInputElement>).current) {
        (inputRef as React.RefObject<HTMLInputElement>).current!.value = '';
      }
      setFileName(null);
      onDelete?.();
    };

    const fileUrl = field.value ? getFileUrl(field.value, fileName) : '';
    const docName = field.value ? getDocumentName(fileUrl) : '';

    return (
      <Box>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={disabled}
          style={{ display: 'none' }}
        />

        {children({
          field,
          fieldState,
          fileUrl,
          docName,
          fileName,
          isUploading,
          progress,
          handleUploadClick,
          handleRemoveFile,
        })}

        {hasError && (
          <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
            {errorMessage || fieldState.error?.message}
          </Typography>
        )}
      </Box>
    );
  }
);
