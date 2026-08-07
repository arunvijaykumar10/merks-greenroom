import type { CheckboxProps } from '@mui/material';
import type { PayeeType } from 'src/pages/admin/payees/types';

import { useState, useCallback } from 'react';

import {
  Box,
  Card,
  Stack,
  Radio,
  Checkbox,
  Typography,
  RadioGroup,
  CardContent,
  FormControlLabel,
} from '@mui/material';

export const PAYEE_TYPE_OPTIONS = [
  {
    id: 'employee',
    label: 'Employee',
    value: 'employee' as PayeeType,
    description:
      'A worker hired directly by the production. You control their work and schedule. Greenroom withholds all required federal, state, and local taxes.',
  },
  {
    id: 'loanout',
    label: 'Loan Out',
    value: 'loanout' as PayeeType,
    description:
      'A worker whose services are provided through their own LLC or corporation. Paid as a business entity. No taxes are withheld by Greenroom. Requires a valid EIN.',
  },
  {
    id: 'vendor',
    label: 'Vendor',
    value: 'vendor' as PayeeType,
    description:
      'An individual or business providing goods, rentals, or operational services (e.g., costume shop, rehearsal studio, equipment rental). Paid by invoice through the vendor billing workflow.',
  },
  {
    id: 'contractor',
    label: 'Contractor',
    value: 'contractor' as PayeeType,
    description:
      'An individual or business providing labor or creative services (e.g., coach, photographer, graphic designer, accompanist). Paid outside payroll with no tax withholding.',
  },
] as const;

interface PayeeTypeSelectionSectionProps {
  onPayeeTypeChange?: (payeeType: PayeeType, profileType?: 'entity' | 'individual') => void;
  isPayrollThirdParty?: boolean;
}

type PayeeTypeSelectionBoxProps = CheckboxProps & {
  selected: boolean;
  disabled?: boolean;
};

const PayeeTypeSelectionBox = ({ selected, disabled, ...props }: PayeeTypeSelectionBoxProps) => (
  <Checkbox
    checked={selected}
    disabled={disabled}
    disableRipple
    icon={
      <Box
        sx={{
          width: 15,
          height: 15,
          borderRadius: '25%',
          border: '2px solid',
          borderColor: disabled ? 'grey.300' : 'grey.400',
          backgroundColor: 'transparent',
        }}
      />
    }
    checkedIcon={
      <Box
        sx={{
          width: 15,
          height: 15,
          borderRadius: '25%',
          border: '2px solid',
          backgroundColor: 'white',
          borderColor: disabled ? 'grey.300' : 'primary.main',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            width: 9,
            height: 9,
            borderRadius: '25%',
            backgroundColor: disabled ? 'grey.300' : 'primary.main',
          }}
        />
      </Box>
    }
    {...props}
  />
);

export const PayeeTypeSelectionSection = ({
  onPayeeTypeChange,
  isPayrollThirdParty = false,
}: PayeeTypeSelectionSectionProps) => {
  const [selectedPayeeType, setSelectedPayeeType] = useState<PayeeType>(
    isPayrollThirdParty ? 'vendor' : 'employee'
  );
  const [profileType, setProfileType] = useState<'entity' | 'individual'>('individual');

  const handlePayeeTypeChange = useCallback(
    (payeeType: PayeeType) => {
      setSelectedPayeeType(payeeType);

      // Reset profile type when payee type changes
      if (payeeType !== 'vendor' && payeeType !== 'contractor') {
        setProfileType('individual');
        onPayeeTypeChange?.(payeeType, 'individual');
      } else {
        onPayeeTypeChange?.(payeeType, profileType);
      }
    },
    [profileType, onPayeeTypeChange]
  );

  const handleProfileTypeChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const newProfileType = event.target.value as 'entity' | 'individual';
      setProfileType(newProfileType);
      onPayeeTypeChange?.(selectedPayeeType, newProfileType);
    },
    [selectedPayeeType, onPayeeTypeChange]
  );

  const showProfileTypeSelection =
    selectedPayeeType === 'vendor' || selectedPayeeType === 'contractor';

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          position: 'relative',
          border: '2px solid',
          borderColor: 'grey.300',
          borderRadius: 2,
          p: 3,
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{
            position: 'absolute',
            top: -8,
            left: 12,
            backgroundColor: 'background.paper',
            px: 1,
            color: 'text.secondary',
            fontWeight: 500,
            fontSize: { xs: '0.75rem', sm: '0.875rem' },
          }}
        >
          Payee Type
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(4, 1fr)',
            },
            gap: { xs: 1.5, sm: 2 },
          }}
        >
          {PAYEE_TYPE_OPTIONS.map((option) => {
            const selected = selectedPayeeType === option.value;
            const disabled =
              isPayrollThirdParty && (option.value === 'employee' || option.value === 'loanout');

            const getBorderColor = () => {
              if (disabled) return 'grey.300';
              if (selected) return 'primary.main';
              return 'grey.300';
            };

            const getBackgroundColor = () => {
              if (disabled) return 'grey.100';
              if (selected) return 'primary.lighter';
              return 'background.paper';
            };

            const getBoxShadow = () => {
              if (selected && !disabled) return '0 8px 32px rgba(0,0,0,0.12)';
              return '0 2px 8px rgba(0,0,0,0.08)';
            };

            const getTransform = () => {
              if (selected && !disabled) return 'translateY(-2px)';
              return 'none';
            };

            const getHoverStyles = () => {
              if (disabled) return {};
              return {
                borderColor: 'primary.main',
                backgroundColor: selected ? 'primary.lighter' : 'action.hover',
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
              };
            };

            const getTextColor = () => {
              if (disabled) return 'text.disabled';
              if (selected) return 'primary.main';
              return 'text.primary';
            };

            return (
              <Card
                key={option.value}
                variant="outlined"
                onClick={() => !disabled && handlePayeeTypeChange(option.value)}
                sx={{
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  border: '2px solid',
                  borderColor: getBorderColor(),
                  backgroundColor: getBackgroundColor(),
                  opacity: disabled ? 0.6 : 1,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: getBoxShadow(),
                  transform: getTransform(),
                  '&:hover': getHoverStyles(),
                }}
              >
                <CardContent
                  sx={{
                    p: { xs: 1.5, sm: 2 },
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Stack direction="row" alignItems="center">
                    <PayeeTypeSelectionBox selected={selected} disabled={disabled} />
                    <Typography variant="subtitle2" color={getTextColor()}>
                      {option.label}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="body2"
                    color={disabled ? 'text.disabled' : 'text.secondary'}
                    sx={{
                      lineHeight: 1.4,
                      fontSize: { xs: '0.75rem', sm: '0.8125rem' },
                    }}
                  >
                    {option.description}
                  </Typography>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Box>

      {showProfileTypeSelection && (
        <Box
          sx={{
            position: 'relative',
            border: '2px solid',
            borderColor: 'grey.300',
            borderRadius: 2,
            p: 3,
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              position: 'absolute',
              top: -8,
              left: 12,
              backgroundColor: 'background.paper',
              px: 1,
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
            }}
          >
            Entity/Individual
          </Typography>
          <RadioGroup
            value={profileType}
            onChange={handleProfileTypeChange}
            row
            sx={{
              display: 'flex',
              gap: { xs: 1.5, sm: 2 },
              flexDirection: { xs: 'column', sm: 'row' },
              '& .MuiFormControlLabel-root': {
                m: 0,
                px: { xs: 1.5, sm: 2 },
                py: { xs: 1, sm: 1.5 },
                border: '2px solid',
                borderColor: 'grey.300',
                borderRadius: 2,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundColor: 'background.paper',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                minWidth: { xs: '100%', sm: 140 },
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                '&:hover': {
                  borderColor: 'primary.main',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                },
                '&:has(input:checked)': {
                  borderColor: 'primary.main',
                  backgroundColor: 'primary.lighter',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                  transform: 'translateY(-1px)',
                },
              },
            }}
          >
            <FormControlLabel
              value="individual"
              control={
                <Radio
                  sx={{
                    color: 'primary.main',
                    '&.Mui-checked': { color: 'primary.dark' },
                    mr: 1,
                  }}
                />
              }
              label="Individual"
            />
            <FormControlLabel
              value="entity"
              control={
                <Radio
                  sx={{
                    color: 'primary.main',
                    '&.Mui-checked': { color: 'primary.dark' },
                    mr: 1,
                  }}
                />
              }
              label="Entity"
            />
          </RadioGroup>
        </Box>
      )}
    </Stack>
  );
};
