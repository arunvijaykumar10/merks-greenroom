import type { PayeeTaxProfiles } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { useSelector } from 'react-redux';
import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react';

import { Box, Stack, Paper, Skeleton, Typography } from '@mui/material';

import { useGetPayeeQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { TaxJurisdictionSection } from './TaxJurisdictionSection';

import type { TabSectionRef } from '../shared/types';

interface PayeeTaxElectionsSectionProps {
  payeeId: number;
  isNavigating: boolean;
}

export const PayeeTaxElectionsSection = forwardRef<TabSectionRef, PayeeTaxElectionsSectionProps>(
  ({ payeeId, isNavigating }, ref) => {
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const sectionRefs = useRef<Record<string, TabSectionRef>>({});

    const { data: payeeData, isLoading } = useGetPayeeQuery(
      { company_id: currentCompanyId || 0, payee_id: payeeId },
      { skip: !currentCompanyId }
    );

    const taxProfiles: PayeeTaxProfiles = useMemo(
      () => payeeData?.data?.payee?.tax_profiles || [],
      [payeeData]
    );

    useImperativeHandle(ref, () => ({
      validate: async () => {
        const refs = Object.values(sectionRefs.current);
        const results = await Promise.all(
          refs.map(async (sectionRef) => {
            if (!sectionRef) return true;
            return await sectionRef.validate();
          })
        );
        return results.every(Boolean);
      },
      submit: async (targetPayeeId?: number) => {
        const refs = Object.values(sectionRefs.current);
        for (const sectionRef of refs) {
          if (sectionRef?.isEditing()) {
            await sectionRef.submit(targetPayeeId);
          }
        }
      },
      isEditing: () =>
        Object.values(sectionRefs.current).some((sectionRef) => sectionRef?.isEditing()),
    }));

    if (isLoading || isNavigating) {
      return (
        <Stack spacing={3}>
          {_.times(2, (index) => (
            <Paper key={index} sx={{ p: 3, border: 1, borderColor: 'divider' }}>
              <Skeleton variant="text" width={200} height={32} sx={{ mb: 2 }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 3 }}>
                {_.times(4, (fieldIndex) => (
                  <Box key={fieldIndex}>
                    <Skeleton variant="text" width={120} height={20} />
                    <Skeleton variant="text" width={180} height={24} sx={{ mt: 0.5 }} />
                  </Box>
                ))}
              </Box>
            </Paper>
          ))}
        </Stack>
      );
    }

    if (!payeeData?.data?.payee) {
      return null;
    }

    if (_.isEmpty(taxProfiles)) {
      return (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No tax profiles available for this payee.
          </Typography>
        </Box>
      );
    }

    return (
      <Stack spacing={3}>
        {_.map(_.sortBy(taxProfiles, 'jurisdiction'), (taxProfile) => (
          <TaxJurisdictionSection
            payeeId={payeeId}
            key={taxProfile.jurisdiction}
            ref={(sectionRef) => {
              if (sectionRef) {
                sectionRefs.current[taxProfile.jurisdiction] = sectionRef;
              }
            }}
            jurisdiction={taxProfile.jurisdiction}
            jurisdictionTaxProfile={taxProfile}
            PayeeDetails={payeeData.data?.payee}
          />
        ))}
      </Stack>
    );
  }
);
