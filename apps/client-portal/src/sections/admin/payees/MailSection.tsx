import React, { useState } from 'react';

import { Stack } from '@mui/material';

import EmailMessageview from './EmailMessageView';
import ReportsLibraryModal from './ReportsLibraryModal';

const MailSection = () => {
  const [openLibrary, setOpenLibrary] = useState(false);
  const [selectedReports, setSelectedReports] = useState<string[]>([
    'Direct deposit authorization',
    'W9',
    'I-9 Employment',
    'Tax Withholding W4',
    'Confidentiality policy',
  ]);

  return (
    <Stack>
      <ReportsLibraryModal
        open={openLibrary}
        onClose={() => setOpenLibrary(false)}
        selectedReports={selectedReports}
        setSelectedReports={setSelectedReports}
      />

      <EmailMessageview
        addDocuments={() => setOpenLibrary(true)}
        selectedReports={selectedReports}
      />
    </Stack>
  );
};

export default MailSection;
