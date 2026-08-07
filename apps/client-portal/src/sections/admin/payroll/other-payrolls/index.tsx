import { m } from 'framer-motion';
import { useRef, useState } from 'react';

import { alpha, useTheme } from '@mui/material/styles';
import {
  Box,
  Card,
  Stack,
  Button,
  Dialog,
  IconButton,
  Typography,
  CardContent,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';

import { useRouter } from 'src/routes/hooks';

import { Iconify } from 'src/components/iconify';

import { PayrollOffCycle } from './off-cycle';
import { PayrollAmendment } from './amendment';
import { PayrollCorrections } from './corrections';

interface PayrollComponentRef {
  submit: () => Promise<number | undefined>;
}

export default function OtherPayrollOptions() {
  const theme = useTheme();
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogType, setDialogType] = useState<'corrections' | 'amendment' | 'off-cycle' | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOffCycleDisabled, setIsOffCycleDisabled] = useState(true);

  const correctionsRef = useRef<PayrollComponentRef>(null);
  const amendmentRef = useRef<PayrollComponentRef>(null);
  const offCycleRef = useRef<PayrollComponentRef>(null);

  const router = useRouter();

  const handleOpenDialog = (type: 'corrections' | 'amendment' | 'off-cycle') => {
    setDialogType(type);
    setOpenDialog(true);
  };

  const onCreateCompletion = (payrollId: number | string) => {
    if (payrollId) {
      setOpenDialog(false);
      setDialogType(null);
      router.push(`/payroll/run_payroll?id=${payrollId}`);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      let payrollId: number | undefined;

      switch (dialogType) {
        case 'corrections':
          payrollId = await correctionsRef.current?.submit();
          break;
        case 'amendment':
          payrollId = await amendmentRef.current?.submit();
          break;
        case 'off-cycle':
          payrollId = await offCycleRef.current?.submit();
          break;
        default:
          break;
      }

      if (payrollId) {
        onCreateCompletion(payrollId);
      }
    } catch (error) {
      console.error('Failed to submit:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setDialogType(null);
  };

  const renderDialogContent = () => {
    switch (dialogType) {
      case 'corrections':
        return <PayrollCorrections ref={correctionsRef} />;
      case 'amendment':
        return <PayrollAmendment ref={amendmentRef} />;
      case 'off-cycle':
        return <PayrollOffCycle ref={offCycleRef} changeDisableState={setIsOffCycleDisabled} />;
      default:
        return null;
    }
  };

  const getDialogTitle = () => {
    switch (dialogType) {
      case 'corrections':
        return 'Run Payroll Corrections';
      case 'amendment':
        return 'Create Amendment Payroll';
      case 'off-cycle':
        return 'Run Off-Cycle Payroll';
      default:
        return '';
    }
  };

  const getActionButtonText = () => {
    switch (dialogType) {
      case 'corrections':
        return 'Create Corrections';
      case 'amendment':
        return 'Create Amendment';
      case 'off-cycle':
        return 'Create Off-Cycle';
      default:
        return 'Create';
    }
  };

  const items = [
    {
      title: 'Off-Cycle Payroll',
      desc: 'Process payroll outside regular schedule',
      action: 'Run Off-Cycle',
      onClick: () => handleOpenDialog('off-cycle'),
      icon: 'solar:calendar-add-bold',
    },
  ];

  return (
    <Box sx={{ p: 3, display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: 1200 }}>
      {items.map((item, idx) => (
        <m.div
          key={item.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: idx * 0.1 }}
          whileHover={{ y: -4 }}
          style={{
            flex: '1 1 280px',
            maxWidth: 320,
            minWidth: 280,
          }}
        >
          <Card
            sx={{
              height: '100%',
              borderRadius: 2,
              border: `1px solid ${alpha(theme.palette.grey[500], 0.12)}`,
              boxShadow: theme.customShadows.card,
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              '&:hover': {
                boxShadow: theme.customShadows.z8,
                borderColor: alpha(theme.palette.primary.main, 0.24),
              },
            }}
          >
            <CardContent sx={{ p: 3, height: '100%' }}>
              <Stack spacing={2} sx={{ height: '100%' }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    bgcolor: alpha(theme.palette.primary.main, 0.08),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Iconify icon={item.icon} width={24} sx={{ color: theme.palette.primary.main }} />
                </Box>

                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                    {item.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                      lineHeight: 1.6,
                    }}
                  >
                    {item.desc}
                  </Typography>
                </Box>

                <Button
                  variant="contained"
                  size="small"
                  onClick={item.onClick}
                  sx={{
                    borderColor: alpha(theme.palette.primary.main, 0.24),
                    textTransform: 'none',
                    fontWeight: 600,
                  }}
                >
                  {item.action}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </m.div>
      ))}

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          {getDialogTitle()}
          <IconButton onClick={handleCloseDialog} size="small">
            <Iconify
              icon="carbon:close"
              width={20}
              sx={{
                fontWeight: 'bold',
                '&:hover': { color: 'red' },
              }}
            />
          </IconButton>
        </DialogTitle>
        <DialogContent>{renderDialogContent()}</DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={isSubmitting || (dialogType === 'off-cycle' && isOffCycleDisabled)}
          >
            {isSubmitting ? 'Creating...' : getActionButtonText()}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
