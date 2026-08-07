import type { AddressInfo } from 'src/pages/common/companies/types';
import type { ExcludedEmailsList, BusinessProfileType } from 'src/pages/common/types';
import type {
  Payee,
  PayeeType,
  AddressParams,
  PrimaryContact,
  RepresentativeType,
  BusineeProfileParams,
  RepresentativeRequest,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Stack, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';
import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useCreatePayeeMutation,
  useUpdatePayeeMutation,
  useLazyFetchProfileQuery,
  useGetExistingPayeesQuery,
  useListExcludedMailsQuery,
  useGetPayeeRepresentativeQuery,
  useListPayeeRepresentativesQuery,
  useGetExistingRepresentativesQuery,
  useCreatePayeeRepresenativesMutation,
  useUpdatePayeeRepresenativesMutation,
} from 'src/pages/admin/payees/api';

import { Label } from 'src/components/label';
import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';
import { FEINField, NameField, EmailField } from 'src/components/form-fields';
import { AddressSection, PrimaryContactSection } from 'src/components/form-sections';

import { getPayeeSectionTitle } from 'src/sections/admin/payees/utils/getPayeeHeaders';
import { createBusinessProfileSchema } from 'src/sections/admin/payees/utils/schemas/businessProfileSchema';
import { getBusinessProfileDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getBusinessProfileDefaultValues';

import { SectionLayout } from '../shared';
import { AddressDisplay } from './AddressDisplay';
import { useBusinessInfoData } from '../../hooks';
import { OnboardingStatusChip } from '../../../components';
import { LoadingSkeleton } from '../shared/LoadingSkeleton';
import { addExcludedEmailsValidation } from '../../utils/excludedEmailsValidation';
import { representativeFeeAndAuthSchema } from '../../../utils/schemas/representativeFeeAndAuthSchema';
import { PayeeRepresentativeAuthorizedAndFeesSection } from './PayeeRepresentativeAuthorizedAndFeesSection';
import { getRepFeesAndAuthDefaultvValues } from '../../../utils/defaultValues/getRepFeesAndAuthDefaultValues';

interface BusinessInfoSchemaArgs {
  isRepresentativeDialog: boolean;
  isRepresentative: boolean;
  validationContext?: {
    otherRepsRehearsalTotal?: number;
    otherRepsPerformanceTotal?: number;
  };
  repType?: RepresentativeType;
  excludedMails?: ExcludedEmailsList;
  isSelectedProfile?: boolean;
  currentPayeeEmail?: string;
}

const createBusinessInfoSchema = ({
  isRepresentativeDialog,
  repType,
  validationContext,
  excludedMails,
  isSelectedProfile = false,
  isRepresentative,
  currentPayeeEmail,
}: BusinessInfoSchemaArgs) => {
  const schema = z
    .object({
      business_info: createBusinessProfileSchema({
        requiredFields: [
          'entity_name',
          'entity_email',
          'primary_contact_email',
          'primary_contact_first_name',
          'primary_contact_last_name',
        ],
      }),
      representative: representativeFeeAndAuthSchema(),
    })
    .superRefine((data, ctx) => {
      addExcludedEmailsValidation({
        email: data.business_info.entity_email,
        ctx,
        emailPath: ['business_info', 'entity_email'],
        excludedMails,
        isSelectedProfile,
        isRepresentative: isRepresentativeDialog || isRepresentative,
        currentPayeeEmail,
      });

      if (!isRepresentativeDialog) return;

      if (!data.representative?.is_authorized)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['representative', 'is_authorized'],
          message: `You must confirm that this ${_.startCase(repType)} is authorized to use Greenroom on the worker's behalf`,
        });

      if (data.representative?.has_check_auth) return;

      if (!data.representative?.fee_performance)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['representative', 'fee_performance'],
          message: 'Rehearsal fee is required',
        });

      if (!data.representative?.fee_rehearsal)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['representative', 'fee_rehearsal'],
          message: 'Performance fee is required',
        });

      const otherRepsRehearsalTotal = validationContext?.otherRepsRehearsalTotal ?? 0;
      const otherRepsPerformanceTotal = validationContext?.otherRepsPerformanceTotal ?? 0;

      const formRehearsalFee = _.toNumber(data.representative?.fee_rehearsal) || 0;
      const formPerformanceFee = _.toNumber(data.representative?.fee_performance) || 0;

      const totalRehearsalPercentage = otherRepsRehearsalTotal + formRehearsalFee;

      if (totalRehearsalPercentage > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['representative', 'fee_rehearsal'],
          message: `Total rehearsal fee (${totalRehearsalPercentage}%) exceeds 100%. Other reps: ${otherRepsRehearsalTotal}%, Current: ${formRehearsalFee}%`,
        });
      }

      const totalPerformancePercentage = otherRepsPerformanceTotal + formPerformanceFee;

      if (totalPerformancePercentage > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['representative', 'fee_performance'],
          message: `Total performance fee (${totalPerformancePercentage}%) exceeds 100%., Other reps: ${otherRepsPerformanceTotal}%, Current: ${formPerformanceFee}%`,
        });
      }
    });

  return schema;
};

type PayeeBusinessInfoSectionFormData = z.infer<ReturnType<typeof createBusinessInfoSchema>>;

interface PayeeBusinessInfoSectionProps {
  payeeId?: number;
  payeeType?: PayeeType;
  profileType?: 'entity' | 'individual';
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  repType?: RepresentativeType;
  isNavigating?: boolean;
  hasRepresentedPayees?: boolean;
  validationContext?: {
    otherRepsRehearsalTotal?: number;
    otherRepsPerformanceTotal?: number;
  };
}

export interface PayeeBusinessInfoSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<number | null>;
  isEditing: () => boolean;
  reset?: () => void;
}

const BusinessInfoFormFields = ({
  onBusinessIdSelect,
  isLoadingProfile,
  isRepresentativeDialog,
  payeeId,
  existingRepresentatives,
}: {
  onBusinessIdSelect: (businessId: number, email: string, isUser: boolean) => void;
  isLoadingProfile: boolean;
  isRepresentativeDialog?: boolean;
  payeeId?: number;
  existingRepresentatives?: { email: string }[];
}) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: existingPayees } = useGetExistingPayeesQuery(undefined, {
    skip: isRepresentativeDialog || !currentCompanyId,
    refetchOnMountOrArgChange: true,
  });
  const { data: existingRepsData } = useGetExistingRepresentativesQuery(undefined, {
    skip: !isRepresentativeDialog || !currentCompanyId,
    refetchOnMountOrArgChange: true,
  });

  const filteredRepresentatives = useMemo(() => {
    if (!existingRepsData?.data || !isRepresentativeDialog) return existingRepsData;

    const existingEmails = new Set(existingRepresentatives?.map((rep) => rep.email) || []);

    return {
      ...existingRepsData,
      data: existingRepsData.data.filter((rep) => !existingEmails.has(rep.email)),
    };
  }, [existingRepsData, isRepresentativeDialog, existingRepresentatives]);

  const profileData = isRepresentativeDialog ? filteredRepresentatives : existingPayees;

  const emailCounts = _.countBy(profileData?.data, 'email');
  const duplicateEmails = _.keys(_.pickBy(emailCounts, (count) => count > 1));

  const businessEmailOptions =
    profileData?.data
      ?.filter((profile) => !duplicateEmails.includes(profile.email) || !profile.is_user)
      ?.map((profile) => ({
        id: profile.id,
        label: profile.email,
        value: profile.email,
        is_user: profile.is_user,
      })) || [];

  if (isLoadingProfile) {
    return <LoadingSkeleton title="Loading..." />;
  }

  return (
    <>
      <Box>
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
          Business Details
        </Typography>
        <Stack spacing={2}>
          <EmailField
            name="business_info.entity_email"
            label="Contact Email *"
            fullWidth
            isPayeeEmailField
            options={businessEmailOptions}
            onUserIdSelect={onBusinessIdSelect}
            disabled={isRepresentativeDialog && Boolean(payeeId)}
          />
          <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
            <NameField
              name="business_info.entity_name"
              label={isRepresentativeDialog ? 'Agency Name *' : 'Entity Name *'}
              allowDigits
            />
            <FEINField name="business_info.ein" label="EIN *" fullWidth />
          </Stack>
        </Stack>
      </Box>
      <Box>
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
          Business Address
        </Typography>
        <AddressSection prefix="business_info.address_attributes" isRequired />
      </Box>
      <Box>
        <PrimaryContactSection prefix="business_info.primary_contact_attributes" />
      </Box>
    </>
  );
};

const BusinessInfoDisplay = ({
  businessProfile,
  businessAddress,
}: {
  businessProfile?: BusinessProfileType;
  businessAddress?: AddressInfo;
}) => (
  <>
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
        Business Details
      </Typography>
      <Stack spacing={2}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Contact Email
          </Typography>
          <Typography variant="body1">{businessProfile?.email || '-'}</Typography>
        </Box>
        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Entity Name
            </Typography>
            <Typography variant="body1">{businessProfile?.company_name || '-'}</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Federal EIN
            </Typography>
            <Typography variant="body1">{businessProfile?.fein || '-'}</Typography>
          </Box>
        </Stack>
      </Stack>
    </Box>
    <AddressDisplay address={businessAddress} title="Business Address Information" />
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
        Primary Contact
      </Typography>
      <Stack spacing={2}>
        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              First Name
            </Typography>
            <Typography variant="body1">
              {businessProfile?.primary_contact?.first_name || '-'}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Last Name
            </Typography>
            <Typography variant="body1">
              {businessProfile?.primary_contact?.last_name || '-'}
            </Typography>
          </Box>
        </Stack>
        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Email
            </Typography>
            <Typography variant="body1">
              {businessProfile?.primary_contact?.email || '-'}
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Box>
  </>
);

const BusinessInfoContent = ({
  isEditing,
  businessProfile,
  businessAddress,
  payeeType,
  onboarded,
  payee,
  payeeId,
  onBusinessIdSelect,
  isLoadingProfile,
  isRepresentativeDialog,
  repType,
  existingRepresentatives,
  hasRepresentedPayees,
}: {
  isEditing: boolean;
  businessProfile?: BusinessProfileType;
  businessAddress?: AddressInfo;
  payeeType?: string;
  onboarded?: boolean;
  payee?: Payee;
  payeeId?: number;
  onBusinessIdSelect?: (businessId: number, email: string, isUser: boolean) => void;
  isLoadingProfile?: boolean;
  isRepresentativeDialog?: boolean;
  repType?: 'agent' | 'manager';
  existingRepresentatives?: { email: string }[];
  hasRepresentedPayees: boolean;
}) => {
  const isCreateMode = useMemo(() => !payeeId, [payeeId]);

  const getPayeeType = () => {
    if (isRepresentativeDialog) return repType;
    if (hasRepresentedPayees) return 'representative';
    return payeeType;
  };

  return (
    <Stack spacing={3}>
      {!isCreateMode && (payeeType === 'vendor' || payeeType === 'contractor') && (
        <Stack spacing={1} direction={{ xs: 'column', sm: 'row' }}>
          <Label color="info" sx={{ textTransform: 'capitalize' }}>
            {_.startCase(getPayeeType())}
          </Label>
          <OnboardingStatusChip
            onboarded={onboarded}
            onboardingStatusDetails={payee?.onboarding_status_details}
          />
        </Stack>
      )}
      {isEditing ? (
        <BusinessInfoFormFields
          onBusinessIdSelect={onBusinessIdSelect || (() => {})}
          isLoadingProfile={isLoadingProfile || false}
          isRepresentativeDialog={isRepresentativeDialog}
          payeeId={payeeId}
          existingRepresentatives={existingRepresentatives}
        />
      ) : (
        <BusinessInfoDisplay businessProfile={businessProfile} businessAddress={businessAddress} />
      )}
    </Stack>
  );
};

export const PayeeBusinessInfoSection = forwardRef<
  PayeeBusinessInfoSectionRef,
  PayeeBusinessInfoSectionProps
>(
  (
    {
      payeeId,
      payeeType: propPayeeType,
      profileType: propProfileType,
      isRepresentativeDialog,
      principalsPayeeId,
      repType,
      isNavigating,
      validationContext,
      hasRepresentedPayees = false,
    },
    ref
  ) => {
    const { isCreateMode, isLoading, payee, businessProfile, businessAddress } =
      useBusinessInfoData(payeeId);

    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const [isEditing, setIsEditing] = useState(isCreateMode);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
    const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
    const [selectedIsUser, setSelectedIsUser] = useState<boolean | null>(null);
    const [updatePayee] = useUpdatePayeeMutation();
    const [createPayee] = useCreatePayeeMutation();
    const [createRepresentative] = useCreatePayeeRepresenativesMutation();
    const [updateRepresentative] = useUpdatePayeeRepresenativesMutation();
    const [fetchProfile, { data: profileData, isLoading: isLoadingProfile }] =
      useLazyFetchProfileQuery();

    const { data: excludedEmailsResponse } = useListExcludedMailsQuery(undefined, {
      skip: !currentCompanyId,
    });

    const { data: allRepresentativesData, isLoading: isLoadingRepresentatives } =
      useListPayeeRepresentativesQuery(
        { company_id: currentCompanyId || 0, payee_id: principalsPayeeId || 0 },
        { skip: !isRepresentativeDialog || !principalsPayeeId || !currentCompanyId }
      );

    const currentRepId = useMemo(
      () => _.find(allRepresentativesData?.data?.representatives, { payee_id: payeeId })?.id,
      [allRepresentativesData, payeeId]
    );

    const { data: currentRepresentativeData, isLoading: isLoadingCurrentRep } =
      useGetPayeeRepresentativeQuery(
        {
          company_id: currentCompanyId || 0,
          payee_id: principalsPayeeId || 0,
          representative_id: currentRepId || 0,
        },
        {
          skip:
            !isRepresentativeDialog ||
            !principalsPayeeId ||
            !payeeId ||
            !currentCompanyId ||
            !currentRepId,
        }
      );

    const isLoadingRepData =
      isRepresentativeDialog && (isLoadingRepresentatives || isLoadingCurrentRep);
    const isOverallLoading = isLoading || isLoadingRepData;

    const computedValidationContext =
      validationContext ||
      (isRepresentativeDialog && principalsPayeeId
        ? {
            otherRepsRehearsalTotal: _.sumBy(
              (allRepresentativesData?.data?.representatives || []).filter(
                (rep) => rep.id !== currentRepresentativeData?.data?.representative?.id
              ),
              (rep) => _.toNumber(rep.fee_rehearsal_percentage) || 0
            ),
            otherRepsPerformanceTotal: _.sumBy(
              (allRepresentativesData?.data?.representatives || []).filter(
                (rep) => rep.id !== currentRepresentativeData?.data?.representative?.id
              ),
              (rep) => _.toNumber(rep.fee_performance_percentage) || 0
            ),
          }
        : undefined);

    const schema = createBusinessInfoSchema({
      isRepresentativeDialog,
      isRepresentative: payee?.is_rep || false,
      validationContext: computedValidationContext,
      repType,
      excludedMails: excludedEmailsResponse?.data,
      isSelectedProfile: Boolean(selectedProfileId),
      currentPayeeEmail: payee?.business_profile?.email || '',
    });

    const getInitialDefaultValues = useCallback(() => {
      const businessDefaultValues = getBusinessProfileDefaultValues({
        businessProfile,
        address: businessAddress,
      });
      const representativeDefaultValues = getRepFeesAndAuthDefaultvValues(
        currentRepresentativeData?.data?.representative
      );

      return {
        business_info: businessDefaultValues,
        ...(isRepresentativeDialog ? { representative: representativeDefaultValues } : {}),
      };
    }, [
      businessProfile,
      businessAddress,
      currentRepresentativeData?.data?.representative,
      isRepresentativeDialog,
    ]);

    const methods = useForm<PayeeBusinessInfoSectionFormData>({
      resolver: zodResolver(schema),
      defaultValues: getInitialDefaultValues(),
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
    } = methods;

    useEffect(() => {
      if (!isOverallLoading) {
        const newDefaultValues = getInitialDefaultValues();
        methods.reset(newDefaultValues);
      }
    }, [methods, getInitialDefaultValues, isOverallLoading]);

    const handleBusinessIdSelect = useCallback(
      (businessId: number, email: string, isUser: boolean) => {
        setSelectedEmail(email);
        setSelectedProfileId(businessId);
        setSelectedIsUser(isUser);
        fetchProfile({ id: businessId, is_user: isUser });
      },
      [fetchProfile]
    );

    useEffect(() => {
      if (profileData?.data && !isLoadingProfile) {
        const profile = profileData.data;
        const defaultValues = getBusinessProfileDefaultValues({
          businessProfile: {
            id: profile.id,
            company_name: profile.is_user ? '' : profile.company_name,
            email: profile.email,
            fein: profile.is_user ? '' : profile.fein,
            primary_contact_id: null,
            primary_contact:
              !profile.is_user && profile.primary_contact
                ? {
                    id: 0,
                    first_name: profile.primary_contact.first_name,
                    last_name: profile.primary_contact.last_name,
                    email: profile.primary_contact.email,
                  }
                : {
                    id: 0,
                    first_name: '',
                    last_name: '',
                    email: '',
                  },
            discarded_at: null,
            created_at: '',
            updated_at: '',
          },
          address: profile.address || undefined,
        });
        methods.setValue('business_info.entity_name', defaultValues.entity_name || '');
        methods.setValue('business_info.entity_email', defaultValues.entity_email || '');
        methods.setValue('business_info.ein', defaultValues.ein || '');
        methods.setValue(
          'business_info.address_attributes.address_1',
          defaultValues.address_attributes?.address_1 || ''
        );
        methods.setValue(
          'business_info.address_attributes.address_2',
          defaultValues.address_attributes?.address_2 || ''
        );
        methods.setValue(
          'business_info.address_attributes.city',
          defaultValues.address_attributes?.city || ''
        );
        methods.setValue(
          'business_info.address_attributes.state',
          defaultValues.address_attributes?.state || ''
        );
        methods.setValue(
          'business_info.address_attributes.zip_code',
          defaultValues.address_attributes?.zip_code || ''
        );
        methods.setValue(
          'business_info.primary_contact_attributes.first_name',
          defaultValues.primary_contact_attributes?.first_name || ''
        );
        methods.setValue(
          'business_info.primary_contact_attributes.last_name',
          defaultValues.primary_contact_attributes?.last_name || ''
        );
        methods.setValue(
          'business_info.primary_contact_attributes.email',
          defaultValues.primary_contact_attributes?.email || ''
        );
      }
    }, [profileData?.data, isLoadingProfile, methods]);

    const buildAddressParams = useCallback(
      (businessChanges: PayeeBusinessInfoSectionFormData['business_info']): AddressParams =>
        _.omitBy(
          {
            address_line_1: businessChanges.address_attributes?.address_1,
            address_line_2: businessChanges.address_attributes?.address_2,
            city: businessChanges.address_attributes?.city,
            state: businessChanges.address_attributes?.state,
            zip_code: businessChanges.address_attributes?.zip_code,
          },
          _.isUndefined
        ),
      []
    );

    const buildPrimaryContactParams = useCallback(
      (businessChanges: PayeeBusinessInfoSectionFormData['business_info']): PrimaryContact =>
        _.omitBy(
          {
            first_name: businessChanges.primary_contact_attributes?.first_name,
            last_name: businessChanges.primary_contact_attributes?.last_name,
            email: businessChanges.primary_contact_attributes?.email,
          },
          _.isUndefined
        ),
      []
    );

    const buildBusinessParams = useCallback(
      (
        businessChanges: PayeeBusinessInfoSectionFormData['business_info'],
        addressParams: AddressParams,
        primaryContactParams: PrimaryContact
      ): BusineeProfileParams =>
        _.omitBy(
          {
            id: selectedProfileId && selectedIsUser === false ? selectedProfileId : undefined,
            ...(businessProfile?.id && { id: businessProfile?.id }),
            company_name: isRepresentativeDialog ? undefined : businessChanges.entity_name,
            fein: businessChanges.ein,
            email: isRepresentativeDialog
              ? undefined
              : selectedEmail || businessChanges.entity_email,
            address: _.isEmpty(addressParams)
              ? undefined
              : { ...addressParams, address_type: 'primary' },
            primary_contact_attributes: _.isEmpty(primaryContactParams)
              ? undefined
              : primaryContactParams,
          },
          _.isUndefined
        ),
      [
        isRepresentativeDialog,
        selectedEmail,
        selectedProfileId,
        selectedIsUser,
        businessProfile?.id,
      ]
    );

    const buildRepresentativeParams = useCallback(
      (
        businessChanges: Partial<PayeeBusinessInfoSectionFormData['business_info']>,
        repChanges: Partial<PayeeBusinessInfoSectionFormData['representative']>
      ): RepresentativeRequest =>
        _.omitBy(
          {
            company_name: businessChanges.entity_name,
            email: businessChanges.entity_email,
            representative_type: repType,
            authorized_to_act: repChanges?.is_authorized,
            check_authorization_received: repChanges?.has_check_auth,
            fee_rehearsal_percentage: repChanges?.fee_rehearsal,
            fee_performance_percentage: repChanges?.fee_performance,
          },
          _.isUndefined
        ),
      [repType]
    );

    const handleRepresentativeCreation = useCallback(
      async (
        representativeParams: RepresentativeRequest,
        businessParams: BusineeProfileParams,
        businessChanges: PayeeBusinessInfoSectionFormData['business_info']
      ) => {
        if (!principalsPayeeId) return null;
        const result = await createRepresentative({
          company_id: currentCompanyId,
          payee_id: principalsPayeeId,
          representatives: [representativeParams],
        }).unwrap();

        const newRepPayeeId = result?.data?.representatives?.[0]?.payee_id;
        if (newRepPayeeId && !_.isEmpty(businessChanges)) {
          await updatePayee({
            company_id: currentCompanyId,
            payee_id: newRepPayeeId,
            payable: { business_profile: businessParams },
          }).unwrap();
        }

        return newRepPayeeId || null;
      },
      [createRepresentative, principalsPayeeId, updatePayee, currentCompanyId]
    );

    const handlePayeeCreation = useCallback(
      async (selectedPayeeType: PayeeType, businessParams: BusineeProfileParams) => {
        const response = await createPayee({
          company_id: currentCompanyId,
          payee: { payee_type: selectedPayeeType },
          payable: { business_profile: businessParams },
        }).unwrap();

        const newPayeeId = response?.data?.payee?.id;
        setIsEditing(false);
        return newPayeeId || null;
      },
      [currentCompanyId, createPayee]
    );

    const handleRepresentativeUpdate = useCallback(
      async (
        repChanges: Partial<PayeeBusinessInfoSectionFormData['representative']>,
        businessChanges: Partial<PayeeBusinessInfoSectionFormData['business_info']>,
        representativeParams: RepresentativeRequest,
        businessParams: BusineeProfileParams
      ) => {
        const repPayeeId = currentRepresentativeData?.data?.representative?.payee_id;

        if (!_.isEmpty(repChanges) && currentRepresentativeData?.data?.representative.id) {
          await updateRepresentative({
            company_id: currentCompanyId,
            payee_id: principalsPayeeId!,
            representative_id: currentRepresentativeData?.data?.representative.id,
            representative: representativeParams,
          }).unwrap();
        }

        if (repPayeeId && !_.isEmpty(businessChanges)) {
          await updatePayee({
            company_id: currentCompanyId,
            payee_id: repPayeeId,
            payable: { business_profile: businessParams },
          }).unwrap();
        }
      },
      [
        currentRepresentativeData,
        updateRepresentative,
        principalsPayeeId,
        updatePayee,
        currentCompanyId,
      ]
    );

    const onSubmit = useCallback(
      async (data: PayeeBusinessInfoSectionFormData, targetId?: number): Promise<number | null> => {
        if (!currentCompanyId) return null;

        const submitId = targetId || payeeId;
        const businessChanges = getFormChanges({
          defaultValues: formDefaultValues?.business_info || {},
          formValues: data.business_info,
        });
        const repChanges = getFormChanges({
          defaultValues: formDefaultValues?.representative || {},
          formValues: data.representative || {},
        });

        if (!submitId && _.isEmpty(businessChanges) && _.isEmpty(repChanges)) return null;

        const addressParams = buildAddressParams(businessChanges);
        const primaryContactParams = buildPrimaryContactParams(businessChanges);
        const businessParams = buildBusinessParams(
          businessChanges,
          addressParams,
          primaryContactParams
        );
        const representativeParams = buildRepresentativeParams(businessChanges, repChanges);

        try {
          setIsSubmitting(true);

          if (!submitId) {
            const selectedPayeeType = propPayeeType || payee?.payee_type || 'vendor';

            if (isRepresentativeDialog && principalsPayeeId) {
              return await handleRepresentativeCreation(
                representativeParams,
                businessParams,
                businessChanges
              );
            }

            return await handlePayeeCreation(selectedPayeeType, businessParams);
          }

          if (isRepresentativeDialog && currentRepresentativeData?.data?.representative) {
            await handleRepresentativeUpdate(
              repChanges,
              businessChanges,
              representativeParams,
              businessParams
            );
          } else if (!_.isEmpty(businessChanges)) {
            await updatePayee({
              company_id: currentCompanyId,
              payee_id: submitId,
              payable: { business_profile: businessParams },
            }).unwrap();
          }

          setIsEditing(false);
          return null;
        } catch (error) {
          toast.error(getApiErrorMessage(error));
          throw error;
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        currentCompanyId,
        payeeId,
        formDefaultValues,
        buildAddressParams,
        buildPrimaryContactParams,
        buildBusinessParams,
        buildRepresentativeParams,
        propPayeeType,
        payee?.payee_type,
        isRepresentativeDialog,
        principalsPayeeId,
        handleRepresentativeCreation,
        handlePayeeCreation,
        currentRepresentativeData,
        handleRepresentativeUpdate,
        updatePayee,
      ]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      if (payee) {
        const { business_profile, addresses } = payee;
        const businessDefaultValues = getBusinessProfileDefaultValues({
          businessProfile: business_profile,
          address: _.find(addresses, { address_type: 'business' }),
        });
        const representativeDefaultValues = getRepFeesAndAuthDefaultvValues(
          currentRepresentativeData?.data?.representative
        );
        methods.reset({
          business_info: businessDefaultValues || {},
          representative: representativeDefaultValues,
        });
      }
      setIsEditing(false);
    }, [payee, methods, currentRepresentativeData]);

    useImperativeHandle(ref, () => ({
      validate: async () => {
        const isValid = await methods.trigger();

        if (!isValid && isRepresentativeDialog) {
          const errors = methods.formState.errors;
          if (errors.representative?.fee_rehearsal || errors.representative?.fee_performance) {
            toast.error('Please fix percentage validation errors before submitting');
          }
        }

        return isValid;
      },
      submit: async (targetPayeeId?: number) => {
        const targetId = targetPayeeId || payeeId;
        let createdId: number | null = null;
        await RHFFormSubmit(async (data: PayeeBusinessInfoSectionFormData) => {
          createdId = await onSubmit(data, targetId);
        })();
        return createdId;
      },
      isEditing: () => isEditing,
      reset: () =>
        methods.reset({
          business_info: getBusinessProfileDefaultValues() || {},
          ...(isRepresentativeDialog ? { representative: getRepFeesAndAuthDefaultvValues() } : {}),
        }),
    }));

    if (isOverallLoading || isNavigating) {
      return <LoadingSkeleton title="Business Information" />;
    }

    const sectionTitle = isRepresentativeDialog
      ? `${getPayeeSectionTitle(
          propPayeeType || payee?.payee_type || 'vendor',
          'businessInfo',
          propProfileType || ('entity' as const)
        )} & Authorization`
      : getPayeeSectionTitle(
          propPayeeType || payee?.payee_type || 'vendor',
          'businessInfo',
          propProfileType || ('entity' as const)
        );

    const content = (
      <SectionLayout
        title={sectionTitle}
        isEditing={isEditing}
        payeeId={payeeId}
        isSubmitting={isSubmitting}
        onToggleEdit={payeeId ? handleToggleEdit : undefined}
        onSave={payeeId ? RHFFormSubmit((data) => onSubmit(data)) : undefined}
        onCancel={handleCancel}
      >
        <Stack spacing={3}>
          <BusinessInfoContent
            isEditing={isEditing}
            businessProfile={businessProfile}
            businessAddress={businessAddress}
            payeeType={propPayeeType || payee?.payee_type}
            onboarded={payee?.onboarded}
            payee={payee}
            hasRepresentedPayees={hasRepresentedPayees}
            payeeId={payeeId}
            onBusinessIdSelect={handleBusinessIdSelect}
            isLoadingProfile={isLoadingProfile}
            isRepresentativeDialog={isRepresentativeDialog || payee?.is_rep || false}
            repType={repType}
            existingRepresentatives={allRepresentativesData?.data?.representatives}
          />
          {isRepresentativeDialog && repType && (
            <PayeeRepresentativeAuthorizedAndFeesSection
              payeeId={payeeId}
              type={repType}
              isRepresentativeDialog={isRepresentativeDialog}
              isEditing={isEditing}
              validationContext={{
                hasOtherAgentWithCheckAuth:
                  repType === 'agent' &&
                  (allRepresentativesData?.data?.representatives || []).some(
                    (rep) =>
                      rep.representative_type === 'agent' &&
                      rep.check_authorization_received &&
                      rep.id !== currentRepresentativeData?.data?.representative?.id
                  ),
              }}
            />
          )}
        </Stack>
      </SectionLayout>
    );

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit((data) => onSubmit(data))}>
        {content}
      </Form>
    );
  }
);

PayeeBusinessInfoSection.displayName = 'PayeeBusinessInfoSection';
