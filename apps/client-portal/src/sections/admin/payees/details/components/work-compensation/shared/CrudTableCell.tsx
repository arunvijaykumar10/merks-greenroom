import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { Box, TableCell, Typography } from '@mui/material';

import { Form } from 'src/components/hook-form';

interface CrudTableCellProps {
  isEditing: boolean;
  editForm?: ReactNode;
  displayValue?: ReactNode;
  align?: 'left' | 'right' | 'center';
  methods?: UseFormReturn<any>;
}

export const CrudTableCell = ({
  isEditing,
  editForm,
  displayValue,
  align = 'left',
  methods,
}: CrudTableCellProps) => {
  const renderEditContent = () => {
    if (methods) {
      return <Form methods={methods}>{editForm}</Form>;
    }
    return editForm;
  };

  const showEditForm = isEditing || (editForm && !displayValue);
  return <TableCell align={align}>{showEditForm ? renderEditContent() : displayValue}</TableCell>;
};

interface TextCellProps {
  value?: string | number | null;
  fontWeight?: number;
  color?: string;
  transform?: 'capitalize' | 'uppercase' | 'lowercase';
  fallback?: string;
}

export const TextCell = ({
  value,
  fontWeight = 400,
  color = 'text.primary',
  transform,
  fallback = '-',
}: TextCellProps) => (
  <Typography
    variant="body2"
    sx={{
      fontWeight,
      color,
      textTransform: transform,
      fontSize: color === 'text.secondary' ? '0.875rem' : undefined,
    }}
  >
    {value || fallback}
  </Typography>
);

export const SecondaryTextCell = ({
  value,
  fallback = '-',
}: {
  value?: string | null;
  fallback?: string;
}) => (
  <Box sx={{ textTransform: 'capitalize', color: 'text.secondary', fontSize: '0.875rem' }}>
    {value || fallback}
  </Box>
);
