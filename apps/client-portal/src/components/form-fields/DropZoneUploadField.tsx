import type { DragEvent } from 'react';

import _ from 'lodash';
import { useRef, useState } from 'react';
import { useFormState, useController } from 'react-hook-form';

import { Box, Stack, Typography } from '@mui/material';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { DocumentUploadField } from './DocumentUploadField';

type DropzoneUploadProps = {
  name: string;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
  label?: string;
};

export const DropZoneUploadField = ({
  name,
  accept,
  maxSize = 10,
  disabled,
  label,
}: DropzoneUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { field } = useController({ name });
  const { errors } = useFormState();

  const error = errors[name]?.message as string | undefined;
  const hasFile = Boolean(field.value);

  // ---------- ✅ Extracted logic ----------
  const borderColor = (() => {
    if (error) return 'error.main';
    if (hasFile) return 'success.main';
    if (isDragging) return 'primary.main';
    return 'grey.400';
  })();

  const iconProps = (() => {
    if (error) return { icon: 'mdi:alert-circle-outline', color: 'error.main' };
    if (hasFile) return { icon: 'mdi:check-circle-outline', color: 'success.main' };
    return { icon: 'mdi:cloud-upload-outline', color: 'grey.500' };
  })();
  // ----------------------------------------

  const validateFile = (file: File): boolean => {
    if (accept) {
      const allowedTypes = _.map(_.split(accept, ','), (ext) => _.toLower(_.trim(ext)));
      const fileExt = '.' + _.toLower(file.name.split('.').pop() ?? '');
      const isValidType = _.includes(allowedTypes, fileExt);

      if (!isValidType) {
        toast.error('The selected file type is not allowed.');
        return false;
      }
    }

    if (file.size > maxSize * 1024 * 1024) {
      toast.error(`File size must be ${maxSize}MB or less.`);
      return false;
    }

    return true;
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const files = event.dataTransfer.files;
    if (files.length > 0 && fileInputRef.current) {
      const file = files[0];
      if (validateFile(file)) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInputRef.current.files = dataTransfer.files;
        fileInputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  };

  const acceptedTypesText = accept
    ? `${_.join(
        _.map(_.split(accept, ','), (ext) => _.toUpper(_.trim(ext).replace('.', ''))),
        ', '
      )} files, up to ${maxSize}MB`
    : `All file types allowed, up to ${maxSize}MB`;

  return (
    <Box
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      sx={{
        border: '2px dashed',
        borderColor,
        borderRadius: 2,
        p: 4,
        textAlign: 'center',
        transition: 'border-color 0.2s ease, background-color 0.2s ease',
      }}
    >
      <Stack spacing={2} alignItems="center" justifyContent="center">
        <Iconify icon={iconProps.icon as any} width={48} height={48} color={iconProps.color} />

        <Typography variant="body1">
          {hasFile ? 'File selected successfully' : 'Choose a file or drag it here'}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {acceptedTypesText}
        </Typography>

        <DocumentUploadField
          name={name}
          accept={accept}
          maxSize={maxSize}
          disabled={disabled}
          label={label || 'Select File'}
          ref={fileInputRef}
        />
      </Stack>
    </Box>
  );
};
