import _ from 'lodash';

interface UseTableImperativeHandleProps {
  editingId: number | null;
  newRows: Array<{ id: string; data: any }>;
  editMethods: { trigger: () => Promise<boolean> };
  addMethods: { trigger: () => Promise<boolean> };
  handleSave: () => Promise<void>;
  handleSaveAll: () => Promise<void>;
}

export const useTableImperativeHandle = ({
  editingId,
  newRows,
  editMethods,
  addMethods,
  handleSave,
  handleSaveAll,
}: UseTableImperativeHandleProps) => ({
  isEditing: () => editingId !== null || _.size(newRows) > 0,
  validate: async () => {
    const editValid = editingId ? await editMethods.trigger() : true;
    const addValid = _.size(newRows) > 0 ? await addMethods.trigger() : true;
    return editValid && addValid;
  },
  submit: async () => {
    if (editingId) {
      await handleSave();
    }
    if (_.size(newRows) > 0) {
      await handleSaveAll();
    }
  },
});
