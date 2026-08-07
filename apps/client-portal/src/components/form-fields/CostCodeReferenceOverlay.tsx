import _ from 'lodash';
import { useState, useEffect } from 'react';

import {
  Paper,
  Table,
  Dialog,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  Typography,
  DialogTitle,
  DialogContent,
  TableContainer,
} from '@mui/material';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCompanyCostCodesQuery } from 'src/pages/common/companies/api';

export const CostCodeReferenceOverlay = () => {
  const [isOpen, setIsOpen] = useState(false);
  const currentCompanyId = useSelector(selectCurrentCompanyId);

  const { data: costCodesResponse } = useGetCompanyCostCodesQuery(currentCompanyId, {
    skip: !currentCompanyId,
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.shiftKey && !isOpen) {
        setIsOpen(true);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!event.shiftKey && isOpen) {
        setIsOpen(false);
      }
    };

    globalThis.addEventListener('keydown', handleKeyDown);
    globalThis.addEventListener('keyup', handleKeyUp);

    return () => {
      globalThis.removeEventListener('keydown', handleKeyDown);
      globalThis.removeEventListener('keyup', handleKeyUp);
    };
  }, [isOpen]);

  return (
    <Dialog
      open={isOpen}
      onClose={() => setIsOpen(false)}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: {
          sx: { maxHeight: '80vh' },
        },
      }}
    >
      <DialogTitle>
        <Typography variant="h6">Cost Code Reference</Typography>
        <Typography variant="caption" color="text.secondary">
          Hold Shift to keep this reference open
        </Typography>
      </DialogTitle>
      <DialogContent>
        <TableContainer component={Paper} sx={{ maxHeight: '60vh' }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>
                  <strong>Code</strong>
                </TableCell>
                <TableCell>
                  <strong>Description</strong>
                </TableCell>
                <TableCell>
                  <strong>Class</strong>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {_.map(costCodesResponse?.data, (code) => (
                <TableRow key={code.id} hover>
                  <TableCell>{code.code_number}</TableCell>
                  <TableCell>{code.expense_name}</TableCell>
                  <TableCell>{code.code_class}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
    </Dialog>
  );
};
