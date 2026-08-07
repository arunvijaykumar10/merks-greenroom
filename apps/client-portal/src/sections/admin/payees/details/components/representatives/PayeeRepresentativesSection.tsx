import type { Representative } from 'src/pages/admin/payees/types';

import { useSelector } from 'react-redux';
import { useMemo, useState, forwardRef, useCallback, useImperativeHandle } from 'react';

import { Stack, Button } from '@mui/material';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useDeletePayeeRepresentativesMutation } from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { PayeeRepresentativeForm } from './PayeeRepresentativeForm';
import { PayeeRepresentativeTable } from './PayeeRepresentativeTable';

interface PayeeRepresentativesSectionProps {
  representatives?: Representative[];
  payeeId: number;
}

export const PayeeRepresentativesSection = forwardRef<
  { isEditing: () => boolean; validate: () => Promise<boolean>; submit: () => Promise<void> },
  PayeeRepresentativesSectionProps
>(({ representatives, payeeId }, ref) => {
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<'agent' | 'manager'>('agent');
  const [selectedRepresentative, setSelectedRepresentative] = useState<Representative | null>();
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [deleteRepresentative] = useDeletePayeeRepresentativesMutation();

  const agents = useMemo(
    () => representatives?.filter((rep) => rep.representative_type === 'agent') || [],
    [representatives]
  );

  const managers = useMemo(
    () => representatives?.filter((rep) => rep.representative_type === 'manager') || [],
    [representatives]
  );

  const canAddRepresentatives = useMemo(() => {
    if (!representatives) return true;

    const hasCheckAuthorization = representatives.some(
      (rep) => rep.representative_type === 'agent' && rep.check_authorization_received
    );

    if (hasCheckAuthorization) return false;

    const totalPerformancePercentages = representatives.reduce(
      (sum, rep) => sum + (Number(rep.fee_performance_percentage) || 0),
      0
    );

    const totalRehearsalPercentages = representatives.reduce(
      (sum, rep) => sum + (Number(rep.fee_rehearsal_percentage) || 0),
      0
    );

    return totalPerformancePercentages < 100 && totalRehearsalPercentages < 100;
  }, [representatives]);

  const handleEdit = useCallback((rep: Representative) => {
    setSelectedRepresentative(rep);
    setFormType(rep.representative_type as 'agent' | 'manager');
    setFormOpen(true);
  }, []);

  const handleAddAgent = useCallback(() => {
    setSelectedRepresentative(null);
    setFormType('agent');
    setFormOpen(true);
  }, []);

  const handleAddManager = useCallback(() => {
    setSelectedRepresentative(null);
    setFormType('manager');
    setFormOpen(true);
  }, []);

  const handleFormClose = useCallback(() => {
    setFormOpen(false);
    setSelectedRepresentative(null);
  }, []);

  const handleDeleteClick = useCallback((representativeId: number) => {
    setDeleteTarget(representativeId);
    setConfirmDeleteOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !currentCompanyId) return;

    try {
      await deleteRepresentative({
        company_id: currentCompanyId,
        payee_id: payeeId,
        representative_id: deleteTarget,
      }).unwrap();
      setConfirmDeleteOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }, [payeeId, deleteTarget, deleteRepresentative, currentCompanyId]);

  const handleDeleteCancel = useCallback(() => {
    setConfirmDeleteOpen(false);
    setDeleteTarget(null);
  }, []);

  useImperativeHandle(ref, () => ({
    isEditing: () => formOpen,
    validate: async () => true,
    submit: async () => {
      if (formOpen) {
        setFormOpen(false);
        setSelectedRepresentative(null);
      }
    },
  }));

  return (
    <>
      <Stack spacing={3}>
        <PayeeRepresentativeTable
          title="Agents"
          representatives={agents}
          emptyMessage="No agents assigned"
          addButtonText="Add Agent"
          representativeType="agent"
          onAdd={canAddRepresentatives ? handleAddAgent : undefined}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />

        <PayeeRepresentativeTable
          title="Managers"
          representatives={managers}
          emptyMessage="No managers assigned"
          addButtonText="Add Manager"
          representativeType="manager"
          onAdd={canAddRepresentatives ? handleAddManager : undefined}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      </Stack>

      <PayeeRepresentativeForm
        open={formOpen}
        onClose={handleFormClose}
        type={formType}
        representative={selectedRepresentative}
        payeeId={payeeId}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={handleDeleteCancel}
        title="Delete Representative"
        content="Are you sure you want to delete this representative? This action cannot be undone."
        action={
          <Button variant="contained" color="error" onClick={handleDeleteConfirm}>
            Delete
          </Button>
        }
      />
    </>
  );
});
