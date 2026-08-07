import type { CompanyUnionConfig } from 'src/pages/common/companies/types';

import _ from 'lodash';
import { useSelector } from 'react-redux';
import { useFormContext } from 'react-hook-form';
import { useMemo, useState, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Stack, Button, MenuItem, Skeleton, IconButton, Typography } from '@mui/material';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useGetUnionQuery } from 'src/pages/common/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateUnionConfigMutation,
  useUpdateUnionConfigMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { RHFSelect } from 'src/components/hook-form';
import {
  EmailField,
  AEAEmployerIdField,
  AEAProductionTitleField,
} from 'src/components/form-fields';

import { ViewField } from '../components';

import type { UnionSetupSchema } from './validation';

interface UnionConfigurationFormProps {
  unionCode: string;
  unionName: string;
  unionId: number;
  onRemove: () => void;
  existingConfigId?: number;
  onSaveSuccess?: (configId: number) => void;
  isViewMode?: boolean;
}

export interface UnionConfigurationFormRef {
  submit: () => Promise<boolean>;
  isInEditMode: () => boolean;
}

export const UnionConfigurationForm = forwardRef<
  UnionConfigurationFormRef,
  UnionConfigurationFormProps
>(
  (
    {
      unionCode,
      unionName,
      unionId,
      onRemove,
      existingConfigId,
      onSaveSuccess,
      isViewMode: isViewModeProp,
    },
    ref
  ) => {
    const { watch } = useFormContext<UnionSetupSchema>();
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const [isSaving, setIsSaving] = useState(false);
    const [isViewMode, setIsViewMode] = useState(isViewModeProp ?? !!existingConfigId);

    const formData = watch();
    const unionData = useMemo(() => formData.unions?.[unionCode], [formData.unions, unionCode]);
    const agreementType = useMemo(() => unionData?.agreementType, [unionData?.agreementType]);

    const [createUnionConfig] = useCreateUnionConfigMutation();
    const [updateUnionConfig] = useUpdateUnionConfigMutation();

    const {
      data: union,
      isLoading: isUnionLoading,
      isFetching: isUnionFetching,
    } = useGetUnionQuery(unionId, { skip: !unionId });

    const unionAgreements = useMemo(() => union?.available_agreement_types || [], [union]);
    const unionAgreementLevels = useMemo(
      () => (agreementType && union?.available_levels_by_agreement?.[agreementType]) || [],
      [agreementType, union]
    );

    const hasAgreements = useMemo(() => !_.isEmpty(unionAgreements), [unionAgreements]);
    const hasLevels = useMemo(() => !_.isEmpty(unionAgreementLevels), [unionAgreementLevels]);
    const isLoading = useMemo(
      () => isUnionLoading || isUnionFetching,
      [isUnionLoading, isUnionFetching]
    );
    const showConfigFields = useMemo(
      () => agreementType && agreementType !== '29_hour_reading',
      [agreementType]
    );

    const buildPayload = useCallback(
      (): Partial<CompanyUnionConfig> => ({
        id: unionId,
        union_type: 'union' as const,
        union_name: unionName,
        agreement_type: unionData?.agreementType || null,
        agreement_type_level: unionData?.agreementmentTypeLevel || null,
        agreement_type_configuration: {
          employer_id: unionData?.agreementTypeConfiguration?.employerId || undefined,
          production_title: unionData?.agreementTypeConfiguration?.productionTitle || undefined,
          business_representative: unionData?.agreementTypeConfiguration?.businessRep || undefined,
        },
      }),
      [unionId, unionName, unionData]
    );

    const handleSave = useCallback(async (): Promise<boolean> => {
      if (!currentCompanyId || !unionData) return false;

      setIsSaving(true);
      try {
        const payload = buildPayload();

        if (existingConfigId) {
          await updateUnionConfig({
            companyId: currentCompanyId,
            id: existingConfigId,
            company_union_configuration: payload,
          }).unwrap();
        } else {
          const result = await createUnionConfig({
            companyId: currentCompanyId,
            company_union_configuration: payload,
          }).unwrap();
          if (result?.id) onSaveSuccess?.(result.id);
        }
        setIsViewMode(true);
        return true;
      } catch (error) {
        const apiError = getApiErrorMessage(error, 'Failed to save union configuration.');
        toast.error(apiError);
        return false;
      } finally {
        setIsSaving(false);
      }
    }, [
      currentCompanyId,
      unionData,
      existingConfigId,
      buildPayload,
      updateUnionConfig,
      createUnionConfig,
      onSaveSuccess,
    ]);

    const handleToggleEditMode = useCallback(() => setIsViewMode(false), []);

    useImperativeHandle(
      ref,
      () => ({
        submit: handleSave,
        isInEditMode: () => !isViewMode,
      }),
      [handleSave, isViewMode]
    );

    if (isLoading) {
      return (
        <Stack
          spacing={2}
          sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
        >
          <Skeleton variant="text" width="40%" height={24} />
          <Skeleton variant="rectangular" height={56} />
          <Skeleton variant="rectangular" height={56} />
        </Stack>
      );
    }

    if (isViewMode) {
      return (
        <Stack
          spacing={2}
          sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="subtitle1" fontWeight={600}>
              {unionName}
            </Typography>
            {!isViewModeProp && (
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Iconify icon="solar:pen-bold" />}
                  onClick={handleToggleEditMode}
                >
                  Edit
                </Button>
                <IconButton size="small" onClick={onRemove} color="error">
                  <Iconify icon="solar:trash-bin-trash-bold" width={20} />
                </IconButton>
              </Stack>
            )}
          </Stack>

          {hasAgreements && <ViewField label="Agreement Type" value={agreementType} />}

          {hasLevels && (
            <ViewField label="Agreement Level" value={unionData?.agreementmentTypeLevel} />
          )}

          {showConfigFields && (
            <>
              <ViewField
                label="Employer ID"
                value={unionData?.agreementTypeConfiguration?.employerId}
              />
              <ViewField
                label="Production Title"
                value={unionData?.agreementTypeConfiguration?.productionTitle}
              />
              <ViewField
                label="Business Representative"
                value={unionData?.agreementTypeConfiguration?.businessRep}
              />
            </>
          )}
        </Stack>
      );
    }

    return (
      <Stack
        spacing={2}
        sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="subtitle1" fontWeight={600}>
            {unionName}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" size="small" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
            <IconButton size="small" onClick={onRemove} color="error" disabled={isSaving}>
              <Iconify icon="solar:trash-bin-trash-bold" width={20} />
            </IconButton>
          </Stack>
        </Stack>

        {hasAgreements && (
          <RHFSelect name={`unions.${unionCode}.agreementType`} label="Agreement Type">
            {_.map(unionAgreements, (agreement) => (
              <MenuItem key={agreement} value={agreement}>
                {agreement}
              </MenuItem>
            ))}
          </RHFSelect>
        )}

        {hasLevels && (
          <RHFSelect name={`unions.${unionCode}.agreementmentTypeLevel`} label="Agreement Level">
            {_.map(unionAgreementLevels, (level) => (
              <MenuItem key={level} value={level}>
                {level}
              </MenuItem>
            ))}
          </RHFSelect>
        )}

        {showConfigFields && (
          <>
            <AEAEmployerIdField
              name={`unions.${unionCode}.agreementTypeConfiguration.employerId`}
              label={`${unionCode} Employer ID`}
            />
            <AEAProductionTitleField
              name={`unions.${unionCode}.agreementTypeConfiguration.productionTitle`}
              label={`${unionCode} Production Title`}
            />
            <EmailField
              name={`unions.${unionCode}.agreementTypeConfiguration.businessRep`}
              label={`${unionCode} Business Representative Email`}
            />
          </>
        )}
      </Stack>
    );
  }
);
