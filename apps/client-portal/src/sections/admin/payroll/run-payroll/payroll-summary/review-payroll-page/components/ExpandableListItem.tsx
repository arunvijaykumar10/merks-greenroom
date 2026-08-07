import type { MouseEvent, ReactElement } from 'react';
import type { BreakdownItem } from 'src/pages/admin/payroll/types';

import { useState } from 'react';

import {
  Box,
  Chip,
  alpha,
  Collapse,
  Typography,
  IconButton,
  ListItemText,
  ListItemButton,
} from '@mui/material';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';

import { BreakdownList } from './BreakdownList';
import { TaxBreakdownList } from './TaxBreakdownList';

interface ExpandableListItemProps {
  title: string;
  amount: number;
  breakdowns?: BreakdownItem[];
  isTaxBreakdown?: boolean;
  employeeTaxes?: BreakdownItem[];
  employerTaxes?: BreakdownItem[];
}

export const ExpandableListItem = ({
  title,
  amount,
  breakdowns,
  isTaxBreakdown,
  employeeTaxes,
  employerTaxes,
}: ExpandableListItemProps): ReactElement => {
  const [expanded, setExpanded] = useState<boolean>(false);

  const isGreenRoom = title === 'Green Room';
  const isPostage = title === 'Postage';
  const isTotalNetPay = title === 'Total Net Pay';
  const isTotalTaxes = title === 'Total Taxes';

  const hasExpandableContent: boolean =
    !isGreenRoom &&
    (Boolean(breakdowns?.length) || Boolean(isTaxBreakdown && employeeTaxes && employerTaxes));

  const handleToggle = (event: MouseEvent<HTMLElement>): void => {
    event.stopPropagation();
    if (hasExpandableContent) {
      setExpanded(!expanded);
    }
  };

  return (
    <>
      <ListItemButton
        onClick={handleToggle}
        divider
        sx={{
          py: 2,
          px: 2,
          borderRadius: 1,
          mb: 0.5,
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            bgcolor: alpha('#000', 0.04),
            transform: 'translateX(4px)',
          },
          ...(expanded && {
            bgcolor: alpha('#000', 0.02),
          }),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 40 }}>
          {hasExpandableContent ? (
            <IconButton
              size="small"
              onClick={handleToggle}
              sx={{
                width: 32,
                height: 32,
                transition: 'transform 0.2s ease-in-out',
                ...(expanded && {
                  transform: 'rotate(180deg)',
                }),
              }}
            >
              <Iconify icon="eva:arrow-ios-downward-fill" width={20} height={20} />
            </IconButton>
          ) : (
            <Box sx={{ width: 32, height: 32 }} />
          )}
        </Box>

        <ListItemText
          primary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body1" fontWeight={isTotalNetPay || isTotalTaxes ? 600 : 500}>
                {title}
              </Typography>
              {isGreenRoom && (
                <Chip
                  size="small"
                  label="Fee"
                  color="primary"
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.7rem' }}
                />
              )}
            </Box>
          }
        />

        <Typography variant="h6" fontWeight={600} sx={{ minWidth: 100, textAlign: 'right' }}>
          {fCurrency(amount)}
        </Typography>
      </ListItemButton>

      {hasExpandableContent && (
        <Collapse in={expanded} timeout={300} unmountOnExit>
          <Box
            sx={{
              ml: 6,
              mr: 2,
              mb: 2,
              borderRadius: 2,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            {(() => {
              if (isTaxBreakdown && employeeTaxes && employerTaxes) {
                return (
                  <TaxBreakdownList employeeTaxes={employeeTaxes} employerTaxes={employerTaxes} />
                );
              }
              if (isPostage) {
                return (
                  <Box sx={{ px: 3, py: 2, bgcolor: 'grey.50' }}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        p: 2,
                        bgcolor: 'background.paper',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="body2" fontWeight={500}>
                        {amount} Checks
                      </Typography>
                      <Typography variant="body2">$1.00 per check mailed</Typography>
                    </Box>
                  </Box>
                );
              }
              return breakdowns && <BreakdownList breakdowns={breakdowns} />;
            })()}
          </Box>
        </Collapse>
      )}
    </>
  );
};
