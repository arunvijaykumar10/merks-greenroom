import React, { useState } from 'react';

import {
  Box,
  Chip,
  List,
  Stack,
  Dialog,
  Button,
  ListItem,
  TextField,
  Typography,
  IconButton,
  DialogTitle,
  ListItemText,
  DialogContent,
  InputAdornment,
} from '@mui/material';

import { Iconify } from 'src/components/iconify';

const ALL_DOCUMENTS = [
  { name: 'Agent/Manager payment auth.', category: 'Taxes and compliance' },
  { name: 'Enroll in Health Benefits', category: 'Payroll, Taxes and compliance' },
  { name: 'Confidentiality Policy', category: 'Taxes and compliance' },
  { name: 'Tax And Compliance Forms', category: 'Taxes and compliance' },
  { name: 'I-9 Employment Verification', category: 'Taxes and compliance' },
  { name: 'Direct Deposit Authorization', category: 'Payroll' },
  { name: 'Tax Withholding (W4)', category: 'Payroll, Taxes and compliance' },
  { name: 'Anti Harassment Policy', category: 'Payroll, Taxes and compliance' },
];

const ReportsLibraryModal = ({
  open,
  onClose,
  selectedReports,
  setSelectedReports,
}: {
  open: boolean;
  onClose: () => void;
  selectedReports: string[];
  setSelectedReports: (reports: string[]) => void;
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDocuments = ALL_DOCUMENTS.filter(
    ({ name, category }) =>
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddReport = (name: string) => {
    if (!selectedReports.includes(name)) {
      setSelectedReports([...selectedReports, name]);
    }
  };

  const handleDelete = (nameToDelete: string) => {
    setSelectedReports(selectedReports.filter((name) => name !== nameToDelete));
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Reports Library</DialogTitle>
      <DialogContent>
        <Typography variant="body2" mb={1}>
          Add reports new payee has to fill out
        </Typography>

        <Stack direction="row" spacing={1} alignItems="center" mb={2}>
          <TextField
            placeholder="Find a report"
            fullWidth
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" />
                </InputAdornment>
              ),
            }}
          />
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap" mb={2}>
          {selectedReports.map((report) => (
            <Chip
              key={report}
              label={report}
              onDelete={() => handleDelete(report)}
              color="success"
              variant="outlined"
            />
          ))}
        </Stack>

        <List>
          {filteredDocuments.map(({ name, category }) => (
            <ListItem
              key={name}
              divider
              secondaryAction={
                <IconButton edge="end" onClick={() => handleAddReport(name)}>
                  <Iconify icon="solar:add-circle-bold" />
                </IconButton>
              }
            >
              <ListItemText
                primary={name}
                secondary={<Typography variant="caption">{category}</Typography>}
              />
            </ListItem>
          ))}
        </List>

        <Box mt={2} textAlign="center" p={2}>
          <Button variant="contained" fullWidth onClick={onClose}>
            Save & Continue
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default ReportsLibraryModal;
