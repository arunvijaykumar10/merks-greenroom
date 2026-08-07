import type {
  Path,
  PathValue,
  ArrayPath,
  FieldValues,
  UseFormReturn,
  FieldArrayWithId,
} from 'react-hook-form';

import _ from 'lodash';
import { useState, useCallback } from 'react';
import { useFieldArray } from 'react-hook-form';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { toast } from 'src/components/snackbar';

import { useTableCrud } from '../../../hooks';
import { useTableImperativeHandle } from '../../../hooks/useTableImperativeHandle';

interface CrudTableSectionConfig<
  TItem,
  TFormData extends FieldValues,
  TBulkFormData extends FieldValues,
> {
  payeeId?: number;
  items: TItem[];
  getDefaultValues: (item?: TItem) => TFormData;
  editMethods: UseFormReturn<TFormData>;
  addMethods: UseFormReturn<TBulkFormData>;
  arrayFieldName: ArrayPath<TBulkFormData>;
  onEdit?: (item: TItem, defaults: TFormData) => void;
  onSave: (data: TFormData, editingId: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onCreate: (data: TBulkFormData) => Promise<void>;
  canAddMore?: boolean;
  maxAddError?: string;
}

export const useCrudTableSection = <
  TItem extends { id?: number },
  TFormData extends FieldValues,
  TBulkFormData extends FieldValues,
>({
  payeeId,
  items,
  getDefaultValues,
  editMethods,
  addMethods,
  arrayFieldName,
  onEdit,
  onSave,
  onDelete,
  onCreate,
  canAddMore = true,
  maxAddError = 'Cannot add more items',
}: CrudTableSectionConfig<TItem, TFormData, TBulkFormData>) => {
  const { fields, append, remove } = useFieldArray({
    control: addMethods.control,
    name: arrayFieldName as ArrayPath<TBulkFormData>,
  });
  const [isAddSubmitting, setIsAddSubmitting] = useState(false);

  const {
    editingId,
    confirmDeleteOpen,
    isSubmitting,
    onEditClick,
    onSaveClick,
    onCancelEdit,
    onDeleteClick,
    onDeleteConfirm,
    onDeleteCancel,
  } = useTableCrud<TItem, TFormData, TFormData>({
    onEdit: (item) => {
      const defaults = getDefaultValues(item);
      onEdit?.(item, defaults);
      editMethods.reset(defaults);
    },
    onSave: async (data) => {
      if (!payeeId || !editingId) return;
      await onSave(data, editingId);
      editMethods.reset();
    },
    onDelete: async (id) => {
      if (!payeeId) return;
      await onDelete(id);
    },
  });

  const handleEdit = useCallback((item: TItem) => onEditClick(item), [onEditClick]);
  const handleSave = editMethods.handleSubmit((data) => onSaveClick(data));

  const handleAddRow = useCallback(() => {
    if (!canAddMore) {
      toast.error(maxAddError);
      return;
    }
    const defaults = getDefaultValues();
    append(defaults as PathValue<TBulkFormData, ArrayPath<TBulkFormData>>);
  }, [canAddMore, maxAddError, getDefaultValues, append]);

  const handleSaveAll = addMethods.handleSubmit(async (data) => {
    if (!payeeId) return;
    const itemsData = data[arrayFieldName as keyof TBulkFormData];
    if (!itemsData || !_.size(itemsData)) return;

    try {
      setIsAddSubmitting(true);
      await onCreate(data);
      addMethods.resetField(arrayFieldName as Path<TBulkFormData>, {
        defaultValue: [] as PathValue<TBulkFormData, Path<TBulkFormData>>,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsAddSubmitting(false);
    }
  });

  const handleCancel = useCallback(() => {
    addMethods.resetField(arrayFieldName as Path<TBulkFormData>, {
      defaultValue: [] as PathValue<TBulkFormData, Path<TBulkFormData>>,
    });
  }, [addMethods, arrayFieldName]);

  const handleDeleteNewRow = useCallback(
    (index: number) => {
      remove(index);
    },
    [remove]
  );

  const newRows = fields.map((field) => ({
    id: field.id,
    data: field as FieldArrayWithId<TBulkFormData, ArrayPath<TBulkFormData>, 'id'>,
  }));

  const tableImperativeHandle = useTableImperativeHandle({
    editingId,
    newRows,
    editMethods,
    addMethods,
    handleSave,
    handleSaveAll,
  });

  const getImperativeHandle = () => ({
    validate: () => tableImperativeHandle.validate(),
    submit: async () => {
      await tableImperativeHandle.submit();
    },
    isEditing: () => tableImperativeHandle.isEditing(),
  });

  return {
    // State
    newRows,
    isAddSubmitting,
    editingId,
    confirmDeleteOpen,
    isSubmitting,

    // Handlers
    handleEdit,
    handleSave,
    handleAddRow,
    handleSaveAll,
    handleCancel,
    handleDeleteNewRow,
    onCancelEdit,
    onDeleteClick,
    onDeleteConfirm,
    onDeleteCancel,

    // Imperative handle
    getImperativeHandle,
  };
};
