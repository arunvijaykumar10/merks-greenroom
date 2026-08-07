import type { Dayjs } from 'dayjs';
import type { IconButtonProps } from '@mui/material/IconButton';
import type {
  FieldErrors,
  UseFormReset,
  UseFormReturn,
  UseFormRegister,
  UseFormHandleSubmit,
} from 'react-hook-form';

import _ from 'lodash';
import dayjs from 'dayjs';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import Drawer from '@mui/material/Drawer';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import {
  Button,
  Switch,
  Divider,
  TextField,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControlLabel,
} from '@mui/material';

import { usePathname } from 'src/routes/hooks';

import { cleanPhoneNumber } from 'src/utils/form/cleanPhoneNo';
import { validatePhoneNumberInput } from 'src/utils/form-validations/phoneValidation';

import { useUpdateUserMutation } from 'src/pages/users/api';
import {
  useProfileQuery,
  useNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from 'src/pages/common/auth/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { AnimateBorder } from 'src/components/animate';
import { Form, RHFTextField } from 'src/components/hook-form';
import { PhoneField } from 'src/components/form-fields/PhoneField';
import { SegmentedDatePicker } from 'src/components/form-fields/SegmentedDatePicker';

import { useAuthContext } from 'src/auth/hooks';

import { AccountButton } from './account-button';
import { SignOutButton } from './sign-out-button';

// ----------------------------------------------------------------------

export type AccountDrawerProps = IconButtonProps & {
  data?: {
    label: string;
    href?: string;
    icon?: React.ReactNode;
    info?: React.ReactNode;
    onClick?: () => void;
  }[];
};

type AccountFormValues = {
  first_name: string;
  last_name: string;
  phone_no: string;
  dob: Dayjs | string | null;
  role: string;
};

type NotificationSettings = {
  reminders: {
    payroll_run: boolean;
  };
  completion: {
    payees_onboarded: boolean;
  };
};

type SupportFormValues = {
  title: string;
  message: string;
};

type AuthUser = {
  user?: {
    first_name?: string;
    last_name?: string;
    phone_no?: string;
    dob?: string;
    super_admin?: boolean;
    full_name?: string;
    email?: string;
  };
  role?: {
    role_type: string;
  };
  photoURL?: string;
} | null;

type AccordionWrapperProps = {
  item: { label: string; icon?: React.ReactNode };
  expanded: string | false;
  expandedKey: string;
  setExpanded: (value: string | false) => void;
  onExpand?: (isExpanded: boolean) => void;
  children: React.ReactNode;
  isEditing?: boolean;
  setIsEditing?: (value: boolean) => void;
};

type ActionButtonsProps = {
  onCancel: () => void;
  onSubmit?: () => void;
  submitText: string;
  isLoading?: boolean;
  disabled?: boolean;
};

type AccountDetailsAccordionProps = {
  item: { label: string; icon?: React.ReactNode };
  expanded: string | false;
  setExpanded: (value: string | false) => void;
  user: AuthUser;
  methods: UseFormReturn<AccountFormValues>;
  onSubmit: (data: AccountFormValues) => void;
  isLoading: boolean;
  isEditing: boolean;
  setIsEditing: (value: boolean) => void;
};

type NotificationSettingsAccordionProps = {
  item: { label: string; icon?: React.ReactNode };
  expanded: string | false;
  setExpanded: (value: string | false) => void;
  notifications: NotificationSettings;
  handleNotificationChange: (category: keyof NotificationSettings, setting: string) => void;
  saveNotificationSettings: () => void;
  isNotificationLoading: boolean;
  hasNotificationChanges: boolean;
};

type SupportAccordionProps = {
  item: { label: string; icon?: React.ReactNode };
  expanded: string | false;
  setExpanded: (value: string | false) => void;
  registerSupport: UseFormRegister<SupportFormValues>;
  handleSupportSubmit: UseFormHandleSubmit<SupportFormValues>;
  onSupportSubmit: (data: SupportFormValues) => void;
  resetSupport: UseFormReset<SupportFormValues>;
  supportErrors: FieldErrors<SupportFormValues>;
};

const AccordionWrapper = ({
  item,
  expanded,
  expandedKey,
  setExpanded,
  onExpand,
  children,
  isEditing,
  setIsEditing,
}: AccordionWrapperProps) => (
  <Accordion
    key={item.label}
    expanded={expanded === expandedKey}
    onChange={() => {
      const isExpanded = expanded === expandedKey;
      setExpanded(isExpanded ? false : expandedKey);
      onExpand?.(isExpanded);
    }}
    sx={{
      boxShadow: 'none',
      '&:before': { display: 'none' },
      bgcolor: 'transparent',
      borderRadius: 1,
      mb: 1,
      border: '1px solid',
      borderColor: 'divider',
    }}
  >
    <AccordionSummary
      expandIcon={
        expanded === expandedKey ? (
          <Iconify icon="eva:arrow-downward-fill" />
        ) : (
          <Iconify icon="eva:arrow-ios-forward-fill" width={16} />
        )
      }
      sx={{ '&:hover': { bgcolor: 'action.hover' }, borderRadius: 1 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
        {item.icon && <Box sx={{ mr: 1, color: 'primary.main' }}>{item.icon}</Box>}
        <Typography variant="body1" sx={{ flexGrow: 1, fontWeight: 500 }}>
          {item.label}
        </Typography>
        {expandedKey === 'account' && expanded === expandedKey && setIsEditing && (
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(!isEditing);
            }}
            sx={{ mr: 1 }}
          >
            <Iconify icon={isEditing ? 'solar:eye-bold' : 'solar:pen-bold'} width={16} />
          </IconButton>
        )}
      </Box>
    </AccordionSummary>
    <AccordionDetails>{children}</AccordionDetails>
  </Accordion>
);

const ActionButtons = ({
  onCancel,
  onSubmit,
  submitText,
  isLoading,
  disabled,
}: ActionButtonsProps) => (
  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
    <Button variant="outlined" onClick={onCancel}>
      Cancel
    </Button>
    <Button type="submit" variant="contained" disabled={disabled} onClick={onSubmit}>
      {isLoading ? 'Saving...' : submitText}
    </Button>
  </Box>
);

const AccountDetailsAccordion = ({
  item,
  expanded,
  setExpanded,
  user,
  methods,
  onSubmit,
  isLoading,
  isEditing,
  setIsEditing,
}: AccountDetailsAccordionProps) => {
  const capitalizeRole = (roleType?: string) =>
    roleType
      ?.split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

  const displayRole = user?.user?.super_admin
    ? 'Super Admin'
    : capitalizeRole(user?.role?.role_type) || '-';

  return (
    <AccordionWrapper
      item={item}
      expanded={expanded}
      expandedKey="account"
      setExpanded={setExpanded}
      isEditing={isEditing}
      setIsEditing={setIsEditing}
      onExpand={(isExpanded: boolean) => {
        if (!isExpanded) {
          methods.reset({
            first_name: user?.user?.first_name || '',
            last_name: user?.user?.last_name || '',
            ...(user?.user?.phone_no && {
              phone_no: validatePhoneNumberInput(user?.user?.phone_no || ''),
            }),
            dob: user?.user?.dob ? dayjs(user.user.dob) : null,
            role: displayRole,
          });
        }
      }}
    >
      {isEditing ? (
        <Form methods={methods} onSubmit={methods.handleSubmit(onSubmit)}>
          <RHFTextField name="first_name" label="First Name" margin="normal" />
          <RHFTextField name="last_name" label="Last Name" margin="normal" />
          <PhoneField name="phone_no" label="Phone Number" margin="normal" />
          <RHFTextField name="role" label="Role" margin="normal" disabled />

          <Box sx={{ mt: 2 }}>
            <SegmentedDatePicker name="dob" label="Date of Birth" disableFuture />
          </Box>

          <ActionButtons
            onCancel={() => {
              setIsEditing(false);
              methods.reset();
            }}
            submitText="Save"
            isLoading={isLoading}
            disabled={isLoading || !methods.formState.isDirty}
          />
        </Form>
      ) : (
        <Box sx={{ py: 1 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              First Name
            </Typography>
            <Typography variant="body1">{user?.user?.first_name || '-'}</Typography>
          </Box>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Last Name
            </Typography>
            <Typography variant="body1">{user?.user?.last_name || '-'}</Typography>
          </Box>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Phone Number
            </Typography>
            <Typography variant="body1">
              {validatePhoneNumberInput(user?.user?.phone_no || '') || '-'}
            </Typography>
          </Box>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Role
            </Typography>
            <Typography variant="body1">{displayRole}</Typography>
          </Box>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Date of Birth
            </Typography>
            <Typography variant="body1">
              {user?.user?.dob ? dayjs(user.user.dob).format('MMM DD, YYYY') : '-'}
            </Typography>
          </Box>
        </Box>
      )}
    </AccordionWrapper>
  );
};

const NotificationSettingsAccordion = ({
  item,
  expanded,
  setExpanded,
  notifications,
  handleNotificationChange,
  saveNotificationSettings,
  isNotificationLoading,
  hasNotificationChanges,
}: NotificationSettingsAccordionProps) => (
  <AccordionWrapper
    item={item}
    expanded={expanded}
    expandedKey="notifications"
    setExpanded={setExpanded}
  >
    <Box sx={{ py: 1 }}>
      <Typography variant="h6" sx={{ mb: 2, color: 'text.primary' }}>
        Email Notifications
      </Typography>
      <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary' }}>
        Reminders
      </Typography>
      <FormControlLabel
        control={
          <Switch
            checked={notifications.reminders.payroll_run}
            onChange={() => handleNotificationChange('reminders', 'payroll_run')}
            color="primary"
          />
        }
        label="To run payroll"
        sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', ml: 0 }}
      />
      <Divider sx={{ my: 2 }} />
      <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary' }}>
        Completion
      </Typography>
      <FormControlLabel
        control={
          <Switch
            checked={notifications.completion.payees_onboarded}
            onChange={() => handleNotificationChange('completion', 'payees_onboarded')}
            color="primary"
          />
        }
        label="All payees onboarded"
        sx={{ mb: 1, display: 'flex', justifyContent: 'space-between', ml: 0 }}
      />
      <ActionButtons
        onCancel={() => setExpanded(false)}
        onSubmit={saveNotificationSettings}
        submitText="Save Settings"
        isLoading={isNotificationLoading}
        disabled={isNotificationLoading || !hasNotificationChanges}
      />
    </Box>
  </AccordionWrapper>
);

const SupportAccordion = ({
  item,
  expanded,
  setExpanded,
  registerSupport,
  handleSupportSubmit,
  onSupportSubmit,
  resetSupport,
  supportErrors,
}: SupportAccordionProps) => (
  <AccordionWrapper
    item={item}
    expanded={expanded}
    expandedKey="support"
    setExpanded={setExpanded}
    onExpand={(isExpanded: boolean) => {
      if (!isExpanded) {
        resetSupport();
      }
    }}
  >
    <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
      If you are experiencing any issues, please let us know. We will try to solve them as soon as
      possible.
    </Typography>
    <form onSubmit={handleSupportSubmit(onSupportSubmit)}>
      <TextField
        {...registerSupport('title', { required: 'Title is required' })}
        fullWidth
        margin="normal"
        label="Title"
        error={!!supportErrors.title}
        helperText={supportErrors.title?.message}
      />
      <TextField
        {...registerSupport('message', { required: 'Message is required' })}
        fullWidth
        margin="normal"
        label="Message"
        multiline
        rows={4}
        error={!!supportErrors.message}
        helperText={supportErrors.message?.message}
      />
      <ActionButtons
        onCancel={() => {
          setExpanded(false);
          resetSupport();
        }}
        submitText="Submit"
      />
    </form>
  </AccordionWrapper>
);

export function AccountDrawer({ data = [], sx, ...other }: AccountDrawerProps) {
  const { user, currentCompany } = useAuthContext();
  const pathname = usePathname();
  const [updateProfile, { isLoading }] = useUpdateUserMutation();
  const [updateNotificationPreferences, { isLoading: isNotificationLoading }] =
    useUpdateNotificationPreferencesMutation();
  const { data: notificationPreferences } = useNotificationPreferencesQuery();
  const { refetch: refetchUser } = useProfileQuery();

  const { value: open, onFalse: handleClose, onTrue: onOpen } = useBoolean();

  const onClose = () => {
    setExpanded(false);
    setIsEditing(false);
    reset();
    resetSupport();
    handleClose();
  };
  const [expanded, setExpanded] = useState<string | false>(false);
  const [isEditing, setIsEditing] = useState(false);

  const getNotificationDefaults = (prefs?: {
    data?: { settings?: NotificationSettings };
  }): NotificationSettings => ({
    reminders: { payroll_run: prefs?.data?.settings?.reminders?.payroll_run ?? true },
    completion: { payees_onboarded: prefs?.data?.settings?.completion?.payees_onboarded ?? true },
  });

  const [notifications, setNotifications] = useState<NotificationSettings>(
    getNotificationDefaults(notificationPreferences)
  );
  const [initialNotifications, setInitialNotifications] = useState<NotificationSettings>(
    getNotificationDefaults(notificationPreferences)
  );

  React.useEffect(() => {
    if (notificationPreferences?.data?.settings) {
      const newSettings = getNotificationDefaults(notificationPreferences);
      setNotifications(newSettings);
      setInitialNotifications(newSettings);
    }
  }, [notificationPreferences]);

  React.useEffect(() => {
    if (open) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const methods = useForm<AccountFormValues>({
    defaultValues: {
      first_name: user?.user?.first_name,
      last_name: user?.user?.last_name,
      phone_no: validatePhoneNumberInput(user?.user?.phone_no || ''),
      dob: user?.user?.dob || '',
      role: user?.user?.super_admin ? 'Super Admin' : user?.role?.role_type || '',
    },
  });

  const { reset } = methods;

  const {
    register: registerSupport,
    handleSubmit: handleSupportSubmit,
    reset: resetSupport,
    formState: { errors: supportErrors },
  } = useForm<SupportFormValues>({
    defaultValues: {
      title: '',
      message: '',
    },
  });

  const onSubmit = async (userData: AccountFormValues) => {
    try {
      const formatDate = (date: Dayjs | string | null) => {
        if (!date) return undefined;
        if (typeof date === 'string') return date;
        return date.format('YYYY-MM-DD');
      };

      await updateProfile({
        id: user?.user?.id,
        user_profile: {
          first_name: userData.first_name,
          last_name: userData.last_name,
          ...(userData?.phone_no !== undefined && {
            phone_no: _.isEmpty(userData.phone_no)
              ? undefined
              : cleanPhoneNumber(userData.phone_no),
          }),
          dob: formatDate(userData.dob),
        },
      }).unwrap();
      refetchUser();

      toast.success('Profile updated successfully');
      setIsEditing(false);
      setExpanded(false);
    } catch {
      toast.error('Failed to update profile');
    }
  };

  const handleNotificationChange = (category: keyof NotificationSettings, setting: string) => {
    setNotifications((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: !(prev[category] as Record<string, boolean>)[setting],
      },
    }));
  };

  const hasNotificationChanges =
    JSON.stringify(notifications) !== JSON.stringify(initialNotifications);

  const saveNotificationSettings = async () => {
    try {
      await updateNotificationPreferences({ settings: notifications }).unwrap();
      setInitialNotifications(notifications);
      toast.success('Notification settings updated successfully');
      setExpanded(false);
    } catch {
      toast.error('Failed to update notification settings');
    }
  };

  const onSupportSubmit = async (supportData: SupportFormValues) => {
    try {
      toast.success('Support request submitted successfully');
      resetSupport();
      setExpanded(false);
    } catch {
      toast.error('Failed to submit support request');
    }
  };

  const renderAvatar = () => (
    <AnimateBorder
      sx={{ mb: 2, p: '6px', width: 96, height: 96, borderRadius: '50%' }}
      slotProps={{
        primaryBorder: { size: 120, sx: { color: 'primary.main' } },
      }}
    >
      <Avatar src={user?.photoURL} alt={user?.user?.full_name} sx={{ width: 1, height: 1 }}>
        {user?.user?.full_name?.charAt(0).toUpperCase()}
      </Avatar>
    </AnimateBorder>
  );

  const renderMenuItem = (item: {
    label: string;
    icon?: React.ReactNode;
    onClick?: () => void;
    info?: React.ReactNode;
  }) => {
    if (item.label === 'Account Details') {
      return (
        <AccountDetailsAccordion
          key={item.label}
          item={item}
          expanded={expanded}
          setExpanded={setExpanded}
          user={user}
          methods={methods}
          onSubmit={onSubmit}
          isLoading={isLoading}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
        />
      );
    }
    if (item.label === 'Notification Settings') {
      return (
        <NotificationSettingsAccordion
          key={item.label}
          item={item}
          expanded={expanded}
          setExpanded={setExpanded}
          notifications={notifications}
          handleNotificationChange={handleNotificationChange}
          saveNotificationSettings={saveNotificationSettings}
          isNotificationLoading={isNotificationLoading}
          hasNotificationChanges={hasNotificationChanges}
        />
      );
    }
    if (item.label === 'Help and Support') {
      return (
        <SupportAccordion
          key={item.label}
          item={item}
          expanded={expanded}
          setExpanded={setExpanded}
          registerSupport={registerSupport}
          handleSupportSubmit={handleSupportSubmit}
          onSupportSubmit={onSupportSubmit}
          resetSupport={resetSupport}
          supportErrors={supportErrors}
        />
      );
    }
    return (
      <Box
        key={item.label}
        onClick={() => {
          item.onClick?.();
          onClose();
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2,
          py: 1.5,
          borderRadius: 1,
          cursor: 'pointer',
          mb: 1,
          border: '1px solid',
          borderColor: 'divider',
          '&:hover': {
            bgcolor: 'action.hover',
            borderColor: 'primary.main',
          },
        }}
      >
        {item.icon && <Box sx={{ mr: 1, color: 'primary.main' }}>{item.icon}</Box>}
        <Typography variant="body1" sx={{ flexGrow: 1, fontWeight: 500 }}>
          {item.label}
        </Typography>
        {item.info && <Box>{item.info}</Box>}
        <Iconify icon="eva:arrow-ios-forward-fill" width={16} sx={{ color: 'text.secondary' }} />
      </Box>
    );
  };

  return (
    <>
      <AccountButton
        onClick={onOpen}
        photoURL={user?.photoURL}
        displayName={user?.user?.full_name}
        sx={sx}
        {...other}
      />
      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{ backdrop: { invisible: true } }}
        PaperProps={{ sx: { width: 450 } }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            top: 12,
            right: 12,
            zIndex: 9,
            position: 'absolute',
          }}
        >
          <Iconify icon="mingcute:close-line" />
        </IconButton>

        <Scrollbar>
          <Box
            sx={{
              pt: 8,
              display: 'flex',
              alignItems: 'center',
              flexDirection: 'column',
            }}
          >
            {renderAvatar()}

            <Typography variant="subtitle1" noWrap sx={{ mt: 2 }}>
              {user?.user?.full_name}
            </Typography>

            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }} noWrap>
              {user?.user?.email || ''}
            </Typography>
            {_.isNumber(currentCompany?.id) && (
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }} noWrap>
                {currentCompany?.name || ''}
              </Typography>
            )}

            <Box sx={{ mt: 3, width: '100%', px: 1 }}>{data.map(renderMenuItem)}</Box>
          </Box>
        </Scrollbar>

        {/* Optional: keep SignOutButton at the bottom */}
        <Box sx={{ p: 2.5 }}>
          <SignOutButton onClose={onClose} />
        </Box>
      </Drawer>
    </>
  );
}
