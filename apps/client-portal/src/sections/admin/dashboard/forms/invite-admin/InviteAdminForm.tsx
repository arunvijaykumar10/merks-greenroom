import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { useInviteUserMutation } from 'src/pages/users/api';

import { toast } from 'src/components/snackbar';
import { AdminRolesField } from 'src/components/form-fields';

import { UserFormBase } from 'src/sections/common/UserFormBase';

import { inviteAdminSchema, type InviteAdminFormData } from './validation';

interface InviteAdminFormProps {
  onClose: () => void;
  isViewMode: boolean;
  onSubmittingChange?: (isSubmitting: boolean) => void;
}

export const InviteAdminForm = ({
  onClose,
  isViewMode,
  onSubmittingChange,
}: InviteAdminFormProps) => {
  const [inviteAdmin, { isLoading }] = useInviteUserMutation();

  const formMethods = useForm<InviteAdminFormData>({
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      role: undefined,
    },
    resolver: zodResolver(inviteAdminSchema),
    mode: 'onChange',
  });

  const onSubmit = async (data: InviteAdminFormData) => {
    onSubmittingChange?.(true);
    const result = await inviteAdmin({
      invitation: {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        access_role_id: typeof data.role === 'object' ? data.role?.value : 0,
      },
    });

    if (result.error) {
      const errorMessage =
        'data' in result.error
          ? (result.error.data as { error: string })?.error || 'An error occurred'
          : 'An error occurred';
      onSubmittingChange?.(false);
      toast.error(errorMessage);
      return;
    }

    toast.success('Admin invited successfully');
    onSubmittingChange?.(false);
    onClose();
  };

  return (
    <UserFormBase
      formMethods={formMethods}
      onSubmit={onSubmit}
      isViewMode={isViewMode}
      submitButtonText="Send Invitation"
      disabled={isLoading}
      onSubmittingChange={onSubmittingChange}
    >
      <AdminRolesField name="role" label="Role/Title *" disabled={isViewMode} />
    </UserFormBase>
  );
};
