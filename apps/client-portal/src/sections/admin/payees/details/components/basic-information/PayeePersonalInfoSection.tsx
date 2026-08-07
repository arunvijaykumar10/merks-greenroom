import type { AddressInfo } from 'src/pages/common/companies/types';
import type { UserProfileType, ExcludedEmailsList } from 'src/pages/common/types';
import type { Payee, PayeeType, ApiErrorResponse } from 'src/pages/admin/payees/types';

import _ from 'lodash';
import { z } from 'zod';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Box, Stack, Typography } from '@mui/material';

import { getFormChanges } from 'src/utils/form';
import { validatePhoneNumberInput } from 'src/utils/form-validations';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useUpdatePayeeMutation,
  useCreatePayeeMutation,
  useLazyFetchProfileQuery,
  useGetExistingPayeesQuery,
  useListExcludedMailsQuery,
} from 'src/pages/admin/payees/api';

import { Label } from 'src/components/label';
import { Form } from 'src/components/hook-form';
import { toast } from 'src/components/snackbar';
import { AddressSection } from 'src/components/form-sections';
import { SegmentedDatePicker } from 'src/components/form-fields/SegmentedDatePicker';
import {
  SSNField,
  NameField,
  EmailField,
  PhoneField,
  GenderField,
  GENDER_OPTIONS,
} from 'src/components/form-fields';

import { OnboardingStatusChip } from 'src/sections/admin/payees/components';
import { getPayeeSectionTitle } from 'src/sections/admin/payees/utils/getPayeeHeaders';
import { createUserProfileSchema } from 'src/sections/admin/payees/utils/schemas/userProfileSchema';
import { getUserProfileDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getUserProfileDefaultValues';

import { SectionLayout } from '../shared';
import { AddressDisplay } from './AddressDisplay';
import { usePersonalInfoData } from '../../hooks';
import { LoadingSkeleton } from '../shared/LoadingSkeleton';
import { addExcludedEmailsValidation } from '../../utils/excludedEmailsValidation';

const createPersonalInfoSchema = ({
  entityType,
  primaryContactMail = '',
  excludedMails,
  isSelectedProfile = false,
  currentPayeeEmail = '',
}: {
  entityType?: 'employee' | 'contractor' | 'vendor' | 'loanout';
  primaryContactMail?: string;
  excludedMails?: ExcludedEmailsList;
  isSelectedProfile?: boolean;
  currentPayeeEmail?: string;
}) =>
  z
    .object({
      personal_info: createUserProfileSchema({
        requiredFields: ['first_name', 'last_name', 'email'],
        entityType,
      }),
    })
    .superRefine((data, ctx) => {
      if (primaryContactMail) {
        if (data.personal_info.email === primaryContactMail) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Email address cannot be the same as the business primary contact email',
            path: ['personal_info', 'email'],
          });
        }
      }
      addExcludedEmailsValidation({
        email: data.personal_info.email,
        ctx,
        emailPath: ['personal_info', 'email'],
        excludedMails,
        isSelectedProfile,
        isRepresentative: false,
        currentPayeeEmail,
      });
    });

export type PayeePersonalInfoSectionFormData = z.infer<ReturnType<typeof createPersonalInfoSchema>>;

interface PayeePersonalInfoSectionProps {
  payeeId?: number;
  payeeType?: PayeeType;
  profileType?: 'entity' | 'individual';
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
  onFormDobChange?: (dob: string | null) => void;
  isNavigating?: boolean;
}

export interface PayeePersonalInfoSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<number | null>;
  isEditing: () => boolean;
  reset?: () => void;
}

interface PersonalInfoFormFieldsProps {
  payee?: Payee;
  isChild: boolean;
  isEmployee: boolean;
  onUserIdSelect: (userId: number, email: string, isUser: boolean) => void;
  isLoadingProfile: boolean;
}

interface PersonalInfoDisplayProps {
  userProfile?: UserProfileType;
  address?: AddressInfo;
  payeeType: string;
}

const PersonalInfoFormFields = ({
  payee,
  isChild,
  isEmployee,
  onUserIdSelect,
  isLoadingProfile,
}: PersonalInfoFormFieldsProps) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const { data: existingPayees } = useGetExistingPayeesQuery(undefined, {
    skip: !currentCompanyId,
    refetchOnMountOrArgChange: true,
  });

  const emailCounts = _.countBy(existingPayees?.data, 'email');
  const duplicateEmails = _.keys(_.pickBy(emailCounts, (count) => count > 1));
  const primaryContactMail = payee?.business_profile?.primary_contact?.email;
  const userEmailOptions =
    existingPayees?.data
      ?.filter(
        (profile) =>
          (!duplicateEmails.includes(profile.email) || profile.is_user) &&
          profile.email !== primaryContactMail
      )
      ?.map((profile) => ({
        id: profile.id,
        label: profile.email,
        value: profile.email,
        is_user: profile.is_user,
      })) || [];

  if (isLoadingProfile) {
    return <LoadingSkeleton />;
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
          Basic Information
        </Typography>
        <Stack spacing={2}>
          <EmailField
            name="personal_info.email"
            label={isChild && isEmployee ? "Parent/Guardian's Email *" : 'Email Address *'}
            fullWidth
            isPayeeEmailField
            options={userEmailOptions}
            onUserIdSelect={(userId: number) => {
              const selectedOption = userEmailOptions.find((option) => option.id === userId);
              if (selectedOption) {
                onUserIdSelect(userId, selectedOption.value, selectedOption.is_user);
              }
            }}
          />

          <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
            <NameField name="personal_info.first_name" label="Legal First Name *" />
            <NameField name="personal_info.last_name" label="Legal Last Name *" />
          </Stack>

          <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
            <SegmentedDatePicker
              name="personal_info.dob"
              label="Date of Birth *"
              maxDate={dayjs()}
              fullWidth
            />
            <GenderField name="personal_info.gender" label="Gender *" fullWidth />
          </Stack>

          <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
            <PhoneField name="personal_info.phone_number" label="Phone Number *" />
            <SSNField name="personal_info.ssn" label="SSN *" />
          </Stack>
        </Stack>
      </Box>

      <Box>
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
          Address
        </Typography>
        <AddressSection prefix="personal_info.address_attributes" isRequired />
      </Box>
    </Stack>
  );
};

const PersonalInfoDisplay = ({ userProfile, address, payeeType }: PersonalInfoDisplayProps) => (
  <Stack spacing={3}>
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
        Basic Information
      </Typography>
      <Stack spacing={2}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Email
          </Typography>
          <Typography variant="body1">{userProfile?.email || '-'}</Typography>
        </Box>

        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              First Name
            </Typography>
            <Typography variant="body1">{userProfile?.first_name || '-'}</Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Last Name
            </Typography>
            <Typography variant="body1">{userProfile?.last_name || '-'}</Typography>
          </Box>
        </Stack>

        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Date of Birth
            </Typography>
            <Typography variant="body1">
              {userProfile?.dob ? dayjs(userProfile.dob).format('MM/DD/YYYY') : '-'}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Gender
            </Typography>
            <Typography variant="body1">
              {userProfile?.gender
                ? _.find(GENDER_OPTIONS, { value: userProfile.gender })?.label
                : '-'}
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={2} direction={{ xs: 'column', md: 'row' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Phone
            </Typography>
            <Typography variant="body1">
              {validatePhoneNumberInput(userProfile?.phone_no || '-')}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary">
              SSN
            </Typography>
            <Typography variant="body1">
              {userProfile?.ssn ? `***-**-${userProfile.ssn.slice(-4)}` : '-'}
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Box>

    <AddressDisplay address={address} />
  </Stack>
);

const PersonalInfoContent = ({
  isEditing,
  isChild,
  isEmployee,
  userProfile,
  address,
  payeeType,
  payeeId,
  onboarded,
  payee,
  onUserIdSelect,
  isLoadingProfile,
}: {
  isEditing: boolean;
  isChild: boolean;
  isEmployee: boolean;
  userProfile?: UserProfileType;
  address?: AddressInfo;
  payeeType: string;
  payeeId?: number;
  onboarded?: boolean;
  payee?: Payee;
  onUserIdSelect?: (userId: number, email: string, isUser: boolean) => void;
  isLoadingProfile?: boolean;
}) => {
  const isCreateMode = !payeeId;

  return (
    <Stack spacing={3}>
      {!isCreateMode && (
        <Stack spacing={1} direction={{ xs: 'column', sm: 'row' }}>
          <Label color="info" sx={{ textTransform: 'capitalize' }}>
            {payeeType}
          </Label>
          <OnboardingStatusChip
            onboarded={onboarded}
            onboardingStatusDetails={payee?.onboarding_status_details}
          />
        </Stack>
      )}
      {isEditing ? (
        <PersonalInfoFormFields
          payee={payee}
          isChild={isChild}
          isEmployee={isEmployee}
          onUserIdSelect={
            onUserIdSelect || ((userId: number, email: string, isUser: boolean) => {})
          }
          isLoadingProfile={isLoadingProfile || false}
        />
      ) : (
        <PersonalInfoDisplay userProfile={userProfile} address={address} payeeType={payeeType} />
      )}
    </Stack>
  );
};

export const PayeePersonalInfoSection = forwardRef<
  PayeePersonalInfoSectionRef,
  PayeePersonalInfoSectionProps
>(
  (
    {
      payeeId,
      payeeType: propPayeeType,
      profileType: propProfileType,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
      onFormDobChange,
      isNavigating,
    },
    ref
  ) => {
    const { isCreateMode, isLoading, payee, userProfile, address, payeeType, isEmployee, isChild } =
      usePersonalInfoData(payeeId);

    const primaryContactMail = useMemo(
      () => payee?.business_profile?.primary_contact?.email,
      [payee?.business_profile?.primary_contact?.email]
    );

    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const [isEditing, setIsEditing] = useState(isCreateMode);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
    const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
    const [selectedIsUser, setSelectedIsUser] = useState<boolean | null>(null);
    const [updatePayee] = useUpdatePayeeMutation();
    const [createPayee] = useCreatePayeeMutation();
    const [fetchProfile, { data: profileData, isLoading: isLoadingProfile }] =
      useLazyFetchProfileQuery();

    const { data: excludedEmailsResponse } = useListExcludedMailsQuery(undefined, {
      skip: !currentCompanyId,
    });

    const entityType = payeeType || propPayeeType;

    const methods = useForm<PayeePersonalInfoSectionFormData>({
      resolver: zodResolver(
        createPersonalInfoSchema({
          entityType,
          primaryContactMail,
          excludedMails: excludedEmailsResponse?.data,
          isSelectedProfile: Boolean(selectedProfileId),
          currentPayeeEmail: payee?.user_profile?.email || '',
        })
      ),
      defaultValues: {
        personal_info: getUserProfileDefaultValues() || {},
      },
      mode: 'onChange',
    });

    const {
      formState: { defaultValues: formDefaultValues },
      handleSubmit: RHFFormSubmit,
      watch,
    } = methods;

    const watchedDob = watch('personal_info.dob');

    useEffect(() => {
      if (onFormDobChange && isCreateMode) {
        const changedDob = dayjs(watchedDob).format('MM-DD-YYYY');
        onFormDobChange(changedDob || null);
      }
    }, [watchedDob, onFormDobChange, isCreateMode]);

    useEffect(() => {
      if (payee) {
        const { user_profile, addresses } = payee;
        const defaultValues = getUserProfileDefaultValues({
          userProfile: user_profile,
          address: _.find(addresses, { address_type: 'primary' }),
        });
        methods.reset({ personal_info: defaultValues || {} });
      }
    }, [payee, methods]);

    const handleUserIdSelect = useCallback(
      (userId: number, email: string, isUser: boolean) => {
        setSelectedEmail(email);
        setSelectedProfileId(userId);
        setSelectedIsUser(isUser);
        fetchProfile({ id: userId, is_user: isUser });
      },
      [fetchProfile]
    );

    useEffect(() => {
      if (profileData?.data && !isLoadingProfile) {
        const profile = profileData.data;
        const defaultValues = getUserProfileDefaultValues({
          userProfile: {
            id: profile.id,
            first_name: profile.is_user ? profile.first_name : '',
            last_name: profile.is_user ? profile.last_name : '',
            email: profile.email,
            phone_no: profile.is_user ? profile.phone_no : '',
            ssn: profile.is_user ? profile.ssn || null : null,
            gender: profile.is_user ? profile.gender || null : null,
            dob: profile.is_user ? profile.dob || null : null,
            super_admin: false,
            active: true,
            discarded_at: null,
            created_at: '',
            updated_at: '',
            legal_status: null,
          },
          address: profile.address || undefined,
        });

        methods.setValue('personal_info.first_name', defaultValues.first_name || '');
        methods.setValue('personal_info.last_name', defaultValues.last_name || '');
        methods.setValue('personal_info.email', defaultValues.email || '');
        methods.setValue('personal_info.phone_number', defaultValues.phone_number || '');
        methods.setValue('personal_info.dob', defaultValues.dob || null);
        methods.setValue('personal_info.gender', defaultValues.gender || '');
        methods.setValue('personal_info.ssn', defaultValues.ssn || '');
        methods.setValue(
          'personal_info.address_attributes.address_1',
          defaultValues.address_attributes?.address_1 || ''
        );
        methods.setValue(
          'personal_info.address_attributes.address_2',
          defaultValues.address_attributes?.address_2 || ''
        );
        methods.setValue(
          'personal_info.address_attributes.city',
          defaultValues.address_attributes?.city || ''
        );
        methods.setValue(
          'personal_info.address_attributes.state',
          defaultValues.address_attributes?.state || ''
        );
        methods.setValue(
          'personal_info.address_attributes.zip_code',
          defaultValues.address_attributes?.zip_code || ''
        );
      }
    }, [profileData?.data, isLoadingProfile, methods]);

    const onSubmit = useCallback(
      async (data: PayeePersonalInfoSectionFormData, targetId?: number): Promise<number | null> => {
        if (!currentCompanyId) return null;

        const submitId = targetId || payeeId;

        const changes = getFormChanges({
          defaultValues: formDefaultValues?.personal_info || {},
          formValues: data.personal_info,
        });

        if (!submitId && _.isEmpty(changes)) return null;

        const addressParams = _.omitBy(
          {
            address_line_1: changes.address_attributes?.address_1,
            address_line_2: changes.address_attributes?.address_2,
            city: changes.address_attributes?.city,
            state: changes.address_attributes?.state,
            zip_code: changes.address_attributes?.zip_code,
          },
          _.isUndefined
        );

        const profileParams = _.omitBy(
          {
            id: selectedProfileId && selectedIsUser === true ? selectedProfileId : undefined,
            first_name: changes.first_name,
            last_name: changes.last_name,
            email: selectedEmail || changes.email,
            dob: changes.dob ? String(changes.dob) : undefined,
            gender: changes.gender,
            ssn: changes.ssn,
            phone_no: changes.phone_number,
            ...(userProfile?.id && { id: userProfile?.id }),
            address: _.isEmpty(addressParams)
              ? undefined
              : { ...addressParams, address_type: 'primary' },
          },
          _.isUndefined
        );

        setIsSubmitting(true);
        try {
          if (!submitId) {
            const selectedPayeeType = propPayeeType || payeeType;

            const response = await createPayee({
              company_id: currentCompanyId,
              payee: { payee_type: selectedPayeeType },
              payable: { profile: profileParams },
            }).unwrap();

            const newPayeeId = response?.data?.payee?.id;

            setIsEditing(false);
            return newPayeeId || null;
          }

          if (!_.isEmpty(changes)) {
            await updatePayee({
              company_id: currentCompanyId,
              payee_id: submitId,
              payable: { profile: profileParams },
            }).unwrap();
          }

          setIsEditing(false);
          return null;
        } catch (error) {
          const apiError = error as ApiErrorResponse;
          const errorMessage = apiError?.data?.message || 'Failed to save personal information';
          toast.error(errorMessage);
          throw error;
        } finally {
          setIsSubmitting(false);
        }
      },
      [
        userProfile?.id,
        currentCompanyId,
        payeeId,
        payeeType,
        propPayeeType,
        selectedProfileId,
        selectedIsUser,
        createPayee,
        updatePayee,
        selectedEmail,
        formDefaultValues?.personal_info,
      ]
    );

    const handleToggleEdit = useCallback(() => {
      setIsEditing(!isEditing);
    }, [isEditing]);

    const handleCancel = useCallback(() => {
      if (payee) {
        const { user_profile, addresses } = payee;
        const defaultValues = getUserProfileDefaultValues({
          userProfile: user_profile,
          address: _.find(addresses, { address_type: 'primary' }),
        });
        methods.reset({ personal_info: defaultValues || {} });
      }
      setIsEditing(false);
    }, [payee, methods]);

    useImperativeHandle(ref, () => ({
      validate: async () => await methods.trigger(),
      submit: async (targetPayeeId?: number) => {
        const targetId = targetPayeeId || payeeId;
        let createdId: number | null = null;
        await RHFFormSubmit(async (data: PayeePersonalInfoSectionFormData) => {
          createdId = await onSubmit(data, targetId);
        })();
        return createdId;
      },
      isEditing: () => isEditing,
      reset: () => methods.reset({ personal_info: getUserProfileDefaultValues() || {} }),
    }));

    if (isLoading || isNavigating) {
      return <LoadingSkeleton />;
    }

    const sectionTitle = getPayeeSectionTitle(
      propPayeeType || payeeType || 'employee',
      'personalInfo',
      propProfileType || 'individual'
    );

    const content = (
      <SectionLayout
        title={sectionTitle}
        isEditing={isEditing}
        payeeId={payeeId}
        isSubmitting={isSubmitting}
        onToggleEdit={payeeId ? handleToggleEdit : undefined}
        onSave={payeeId ? RHFFormSubmit((data) => onSubmit(data)) : undefined}
        onCancel={payeeId ? handleCancel : undefined}
      >
        <PersonalInfoContent
          isEditing={isEditing}
          isChild={Boolean(isChild)}
          payeeId={payeeId}
          isEmployee={Boolean(isEmployee)}
          userProfile={userProfile}
          address={address}
          payeeType={payeeType || ''}
          onboarded={payee?.onboarded}
          payee={payee}
          onUserIdSelect={handleUserIdSelect}
          isLoadingProfile={isLoadingProfile}
        />
      </SectionLayout>
    );

    return (
      <Form methods={methods} onSubmit={RHFFormSubmit((data) => onSubmit(data))}>
        {content}
      </Form>
    );
  }
);

PayeePersonalInfoSection.displayName = 'PayeePersonalInfoSection';
