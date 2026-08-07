import _ from 'lodash';
import { useFormContext } from 'react-hook-form';
import {
  useRef,
  useMemo,
  useState,
  useEffect,
  createRef,
  forwardRef,
  useCallback,
  useImperativeHandle,
} from 'react';

import { Stack, Button, MenuItem } from '@mui/material';

import { Iconify } from 'src/components/iconify';
import { RHFSelect } from 'src/components/hook-form';
import { CustomRHFRadioGroup } from 'src/components/form-fields';

import { useAuthContext } from 'src/auth/hooks';

import { ViewField } from '../components';
import { UNION_OPTIONS } from '../../utils';
import { useUnionData } from './useUnionData';
import { getFieldValue, getFieldLabel, getUnionConfigForCode } from './utils';
import { UnionConfigurationForm, type UnionConfigurationFormRef } from './UnionConfigurationForm';

import type { UnionSetupSchema } from './validation';

interface UnionSetupContentProps {
  isViewMode: boolean;
}

export interface UnionSetupContentRef {
  submitAllUnions: () => Promise<boolean>;
}

const EMPTY_UNION_CONFIG = {
  agreementType: null,
  agreementTypeConfiguration: { employerId: '', productionTitle: '', businessRep: '' },
  agreementmentTypeLevel: null,
};

export const UnionSetupContent = forwardRef<UnionSetupContentRef, UnionSetupContentProps>(
  ({ isViewMode }, ref) => {
    const { watch, reset, getValues, setValue, trigger } = useFormContext<UnionSetupSchema>();
    const { currentCompany } = useAuthContext();
    const { unionOptions } = useUnionData();

    const formData = watch();
    const [selectedUnionToAdd, setSelectedUnionToAdd] = useState('');
    const [showAddUnion, setShowAddUnion] = useState(false);
    const unionRefsMap = useRef<Record<string, React.RefObject<UnionConfigurationFormRef>>>({});
    const prevUnionStatusRef = useRef<string | undefined>();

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
      _.forEach(configuredUnionCodes, (unionCode) => {
        if (!unionRefsMap.current[unionCode]) {
          unionRefsMap.current[unionCode] = createRef<UnionConfigurationFormRef>();
        }
      });
    }, [configuredUnionCodes]);

    useEffect(() => {
      if (prevUnionStatusRef.current === 'union' && unionStatus === 'non-union') {
        reset({ unionStatus: getValues().unionStatus });
      }
      prevUnionStatusRef.current = unionStatus;
    }, [unionStatus, reset, getValues]);

    const submitAllUnions = useCallback(async (): Promise<boolean> => {
      const unionsInEditMode = _.filter(
        configuredUnionCodes,
        (unionCode) => unionRefsMap.current[unionCode]?.current?.isInEditMode() ?? false
      );

      if (_.isEmpty(unionsInEditMode)) return true;

      const results = await Promise.all(
        _.map(unionsInEditMode, async (unionCode) => {
          const unionRef = unionRefsMap.current[unionCode]?.current;
          return unionRef ? await unionRef.submit() : false;
        })
      );

      return _.every(results);
    }, [configuredUnionCodes]);

    useImperativeHandle(ref, () => ({ submitAllUnions }), [submitAllUnions]);

    const handleAddUnion = useCallback(
      (unionCode: string) => {
        if (!unionCode) return;
        const currentUnions = formData.unions || {};
        setValue('unions', {
          ...currentUnions,
          [unionCode]: EMPTY_UNION_CONFIG,
        });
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
        if (unionCode) {
          handleAddUnion(unionCode);
        }
      },
      [unionOptions, handleAddUnion]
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

    if (isViewMode) {
      return (
        <Stack spacing={2}>
          <ViewField label="Union Status" value={getFieldLabel(formData.unionStatus)} />
          {isUnionProduction && _.map(configuredUnionCodes, renderUnionForm)}
        </Stack>
      );
    }

    return (
      <Stack spacing={3}>
        <CustomRHFRadioGroup
          name="unionStatus"
          label="Is this a union production?"
          options={UNION_OPTIONS}
          row
        />

        {isUnionProduction && _.map(configuredUnionCodes, renderUnionForm)}

        {isUnionProduction && hasAvailableUnions && (
          <Stack spacing={2}>
            {showAddUnion || !hasConfiguredUnions ? (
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
            ) : (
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
                  '&:hover': {
                    bgcolor: 'primary.lighter',
                  },
                }}
              >
                Add Union
              </Button>
            )}
          </Stack>
        )}
      </Stack>
    );
  }
);
