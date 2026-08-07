import _ from 'lodash';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useMemo, useState, useEffect, createRef, useCallback } from 'react';

import LoadingButton from '@mui/lab/LoadingButton';
import { Alert, Stack, Button, MenuItem, IconButton, Typography } from '@mui/material';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreateUnionConfigMutation,
  useUpdateUnionConfigMutation,
  useDeleteUnionConfigMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, RHFSelect } from 'src/components/hook-form';
import { CustomRHFRadioGroup } from 'src/components/form-fields';

import { useAuthContext } from 'src/auth/hooks';

import { UNION_OPTIONS } from '../admin/dashboard/utils';
import {
  useUnionData,
  getFieldValue,
  unionSetupSchema,
  type UnionSetupSchema,
  getUnionConfigForCode,
  UnionConfigurationForm,
  type UnionConfigurationFormRef,
} from '../admin/dashboard/forms/union-setup';

const InfoBanner = ({ onClose }: { onClose: () => void }) => (
  <Alert
    severity="info"
    action={
      <IconButton size="small" onClick={onClose}>
        <Iconify icon="solar:close-circle-bold" />
      </IconButton>
    }
  >
    <Typography variant="subtitle2" gutterBottom>
      Why do we collect this?
    </Typography>
    <Typography variant="body2">
      Accurate information is vital for timely and correct calculations, remittances, and reporting
      of workers pension and health benefits. Inaccuracies may lead to late fees or damages from the
      funds and could impact worker coverage.
    </Typography>
  </Alert>
);

const EMPTY_UNION_CONFIG = {
  agreementType: null,
  agreementTypeConfiguration: { employerId: '', productionTitle: '', businessRep: '' },
  agreementmentTypeLevel: null,
};

export const UnionsTab = () => {
  const [showInfoBanner, setShowInfoBanner] = useState(true);
  const [isViewMode, setIsViewMode] = useState(true);
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { currentCompany } = useAuthContext();
  const { unionOptions } = useUnionData();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedUnionToAdd, setSelectedUnionToAdd] = useState('');
  const [showAddUnion, setShowAddUnion] = useState(false);
  const unionRefsMap = useRef<Record<string, React.RefObject<UnionConfigurationFormRef>>>({});

  const [createUnionConfig] = useCreateUnionConfigMutation();
  const [updateUnionConfig] = useUpdateUnionConfigMutation();
  const [deleteUnionConfig] = useDeleteUnionConfigMutation();

  const defaultValues = useMemo(() => {
    const unionConfigs = currentCompany?.union_configs || [];
    const firstConfig = unionConfigs[0];
    const unionsConfig = _.reduce(
      unionConfigs,
      (acc, config) => {
        const unionData = _.find(unionOptions, { value: config.union_name });
        const unionCode = unionData?.code || config.union_name;
        if (!unionCode) return acc;
        return {
          ...acc,
          [unionCode]: {
            agreementType: config.agreement_type,
            agreementTypeConfiguration: {
              employerId: config.agreement_type_configuration?.employer_id || '',
              productionTitle: config.agreement_type_configuration?.production_title || '',
              businessRep: config.agreement_type_configuration?.business_representative || '',
            },
            agreementmentTypeLevel: config.agreement_type_level || '',
          },
        };
      },
      {}
    );
    return {
      unionStatus: firstConfig?.union_type || 'non-union',
      unions: unionsConfig,
    };
  }, [currentCompany?.union_configs, unionOptions]);

  const methods = useForm<UnionSetupSchema>({
    defaultValues,
    resolver: zodResolver(unionSetupSchema),
    mode: 'onChange',
  });

  const { handleSubmit, reset, watch, setValue, trigger } = methods;

  useEffect(() => reset(defaultValues), [reset, defaultValues]);

  const formData = watch();
  const unionStatus = useMemo(() => getFieldValue(formData.unionStatus), [formData.unionStatus]);
  const configuredUnionCodes = useMemo(() => _.keys(formData.unions || {}), [formData.unions]);
  const availableUnions = useMemo(
    () => _.filter(unionOptions, (opt) => !_.includes(configuredUnionCodes, opt.code)),
    [unionOptions, configuredUnionCodes]
  );
  const isUnionProduction = useMemo(() => unionStatus === 'union', [unionStatus]);
  const hasAvailableUnions = useMemo(() => !_.isEmpty(availableUnions), [availableUnions]);
  const hasConfiguredUnions = useMemo(
    () => !_.isEmpty(configuredUnionCodes),
    [configuredUnionCodes]
  );

  useEffect(() => {
    if (unionStatus === 'non-union' && !_.isEmpty(formData.unions)) {
      const unionConfigIds = _.compact(
        _.map(currentCompany?.union_configs || [], (config) => {
          if (config.union_type === 'union') return config.id;
          return null;
        })
      );
      setValue('unions', {});
      setValue('deleted_unions', unionConfigIds);
    }
  }, [unionStatus, currentCompany?.union_configs, formData.unions, setValue]);

  useEffect(() => {
    _.forEach(configuredUnionCodes, (unionCode) => {
      if (!unionRefsMap.current[unionCode]) {
        unionRefsMap.current[unionCode] = createRef<UnionConfigurationFormRef>();
      }
    });
  }, [configuredUnionCodes]);

  const handleAddUnion = useCallback(
    (unionCode: string) => {
      if (!unionCode) return;
      const currentUnions = formData.unions || {};
      setValue('unions', { ...currentUnions, [unionCode]: EMPTY_UNION_CONFIG });
      setValue('_tempUnionSelect', '');
      setSelectedUnionToAdd('');
      setShowAddUnion(false);
      trigger('_tempUnionSelect');
    },
    [setValue, formData.unions, trigger]
  );

  const handleRemoveUnion = useCallback(
    ({ unionCode, configId }: { unionCode: string; configId: number }) => {
      const updatedUnions = { ...formData.unions };
      delete updatedUnions[unionCode];
      setValue('unions', updatedUnions);
      const deletedUnions = formData.deleted_unions || [];
      setValue('deleted_unions', _.uniq([...deletedUnions, configId]));
    },
    [formData.unions, formData.deleted_unions, setValue]
  );

  const handleUnionSelectChange = useCallback(
    (unionValue: string) => {
      const selectedUnion = _.find(unionOptions, { value: unionValue });
      const unionCode = selectedUnion?.code || '';
      if (unionCode) handleAddUnion(unionCode);
    },
    [unionOptions, handleAddUnion]
  );

  const onSubmit = useCallback(
    async (data: UnionSetupSchema) => {
      setIsSubmitting(true);
      try {
        const unionsInEditMode = _.filter(
          configuredUnionCodes,
          (unionCode) => unionRefsMap.current[unionCode]?.current?.isInEditMode() ?? false
        );
        if (!_.isEmpty(unionsInEditMode)) {
          const results = await Promise.all(
            _.map(unionsInEditMode, async (unionCode) => {
              const unionRef = unionRefsMap.current[unionCode]?.current;
              return unionRef ? await unionRef.submit() : false;
            })
          );
          if (!_.every(results)) return;
        }

        const unionStatusValue = _.isObject(data.unionStatus)
          ? data.unionStatus.value
          : data.unionStatus;

        if (data.deleted_unions && !_.isEmpty(data.deleted_unions)) {
          await Promise.all(
            _.map(data.deleted_unions, async (unionConfigId) => {
              await deleteUnionConfig({ companyId: currentCompanyId, id: unionConfigId }).unwrap();
            })
          );
        }

        if (unionStatusValue === 'non-union') {
          const nonUnionConfigId = _.find(currentCompany?.union_configs || [], {
            union_type: 'non-union',
          })?.id;
          if (nonUnionConfigId) {
            await updateUnionConfig({
              companyId: currentCompanyId,
              id: nonUnionConfigId,
              company_union_configuration: { union_type: 'non-union' },
            });
          } else {
            await createUnionConfig({
              companyId: currentCompanyId,
              company_union_configuration: { union_type: 'non-union' },
            });
          }
        }
        setIsViewMode(true);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      currentCompany,
      currentCompanyId,
      configuredUnionCodes,
      updateUnionConfig,
      createUnionConfig,
      deleteUnionConfig,
    ]
  );

  const renderUnionForm = useCallback(
    (unionCode: string) => {
      const unionConfig = getUnionConfigForCode(
        unionCode,
        unionOptions,
        currentCompany?.union_configs
      );
      if (!unionRefsMap.current[unionCode]) {
        unionRefsMap.current[unionCode] = createRef<UnionConfigurationFormRef>();
      }
      return (
        <UnionConfigurationForm
          key={unionCode}
          ref={unionRefsMap.current[unionCode]}
          unionCode={unionCode}
          unionName={unionConfig.unionName}
          unionId={unionConfig.unionId}
          existingConfigId={unionConfig.existingConfigId}
          onRemove={() =>
            handleRemoveUnion({ unionCode, configId: unionConfig.existingConfigId || 0 })
          }
          isViewMode={isViewMode}
        />
      );
    },
    [unionOptions, currentCompany?.union_configs, handleRemoveUnion, isViewMode]
  );

  return (
    <Stack spacing={4}>
      {showInfoBanner && <InfoBanner onClose={() => setShowInfoBanner(false)} />}
      <Form methods={methods} onSubmit={handleSubmit(onSubmit)} disabled={isSubmitting}>
        <Stack spacing={3}>
          {isViewMode ? (
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Union Configuration</Typography>
              <Button
                variant="outlined"
                startIcon={<Iconify icon="solar:pen-bold" />}
                onClick={() => setIsViewMode(false)}
              >
                Edit
              </Button>
            </Stack>
          ) : (
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Union Configuration</Typography>
              <LoadingButton
                variant="contained"
                startIcon={<Iconify icon="solar:diskette-bold" />}
                onClick={handleSubmit(onSubmit)}
                loading={isSubmitting}
              >
                Save
              </LoadingButton>
            </Stack>
          )}
          <CustomRHFRadioGroup
            name="unionStatus"
            label="Is this a union production?"
            options={UNION_OPTIONS}
            row
            disabled={isViewMode}
          />
          {isUnionProduction && configuredUnionCodes.map(renderUnionForm)}
          {isUnionProduction && !isViewMode && (
            <Stack spacing={2}>
              {(() => {
                if (showAddUnion || !hasConfiguredUnions) {
                  return (
                    <RHFSelect
                      name="_tempUnionSelect"
                      label="Select Union to Add"
                      value={selectedUnionToAdd}
                      onChange={(e) => handleUnionSelectChange(e.target.value)}
                      sx={{ maxWidth: 400 }}
                    >
                      {_.map(availableUnions, (union) => (
                        <MenuItem key={union.value} value={union.value}>
                          {union.label}
                        </MenuItem>
                      ))}
                    </RHFSelect>
                  );
                }
                if (hasAvailableUnions) {
                  return (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => setShowAddUnion(true)}
                      startIcon={<Iconify icon="ph:plus-circle-bold" />}
                      sx={{
                        whiteSpace: 'nowrap',
                        bgcolor: 'primary.lighter',
                        alignSelf: 'flex-start',
                        color: 'primary.dark',
                        fontWeight: 500,
                        textTransform: 'none',
                        borderRadius: 2,
                        '&:hover': { bgcolor: 'primary.lighter' },
                      }}
                    >
                      Add Union
                    </Button>
                  );
                }
                return null;
              })()}
            </Stack>
          )}
        </Stack>
      </Form>
    </Stack>
  );
};
