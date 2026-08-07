import { useState, useCallback } from 'react';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { toast } from 'src/components/snackbar';

interface UseTableCrudOptions<TData, TCreate, TUpdate> {
  onEdit?: (item: TData) => void;
  onSave?: (data: TUpdate) => Promise<void>;
  onAdd?: (data: TCreate) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export const useTableCrud = <TData, TCreate, TUpdate>({
  onEdit,
  onSave,
  onAdd,
  onDelete,
}: UseTableCrudOptions<TData, TCreate, TUpdate>) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onEditClick = useCallback(
    (item: TData) => {
      onEdit?.(item);
      setEditingId((item as { id?: number }).id || null);
    },
    [onEdit]
  );

  const onSaveClick = useCallback(
    async (data: TUpdate) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        await onSave?.(data);

        setEditingId(null);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [onSave, isSubmitting]
  );

  const onAddClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  }, []);

  const onAddSubmit = useCallback(
    async (data: TCreate) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        await onAdd?.(data);

        setAnchorEl(null);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [onAdd, isSubmitting]
  );

  const onCancelAdd = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const onCancelEdit = useCallback(() => {
    setEditingId(null);
  }, []);

  const onDeleteClick = useCallback((id: number) => {
    setDeleteTarget(id);
    setConfirmDeleteOpen(true);
  }, []);

  const onDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onDelete?.(deleteTarget);

      setConfirmDeleteOpen(false);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }, [deleteTarget, onDelete, isSubmitting]);

  const onDeleteCancel = useCallback(() => {
    setConfirmDeleteOpen(false);
    setDeleteTarget(null);
  }, []);

  return {
    editingId,
    anchorEl,
    deleteTarget,
    confirmDeleteOpen,
    isSubmitting,
    onEditClick,
    onSaveClick,
    onAddClick,
    onAddSubmit,
    onCancelAdd,
    onCancelEdit,
    onDeleteClick,
    onDeleteConfirm,
    onDeleteCancel,
  };
};
