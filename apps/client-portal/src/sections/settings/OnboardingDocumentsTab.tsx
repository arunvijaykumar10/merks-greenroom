import _ from 'lodash';
import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';

import {
  Card,
  Stack,
  Table,
  Button,
  Dialog,
  Switch,
  Tooltip,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  IconButton,
  Typography,
  DialogTitle,
  DialogContent,
  DialogActions,
  TableContainer,
  FormControlLabel,
} from '@mui/material';

import { getFormChanges } from 'src/utils/form/getFormChanges';

import { useSelector } from 'src/redux/store';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useGetCustomDocumentsQuery,
  useDeleteDocumentSettingMutation,
  useUpdateDocumentSettingMutation,
  useCreateDocumentSettingMutation,
} from 'src/pages/common/companies/api';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { RHFTextField } from 'src/components/hook-form';

// ----------------------------------------------------------------------

interface Document {
  id: number | string;
  name: string;
  doc_type?: string;
  source?: string;
  required?: boolean;
  isBoilerplate: boolean;
}

interface DocumentFormData {
  name: string;
}

// ----------------------------------------------------------------------

const useDocumentOperations = () => {
  const companyId = useSelector(selectCurrentCompanyId);

  const { data: customDocuments = [] } = useGetCustomDocumentsQuery(companyId);
  const [deleteDocument] = useDeleteDocumentSettingMutation();
  const [updateDocument] = useUpdateDocumentSettingMutation();
  const [createDocument] = useCreateDocumentSettingMutation();

  const documents: Document[] = _.map(customDocuments, (doc) => ({
    id: _.get(doc, 'id', 0),
    name: _.get(doc, 'name', ''),
    doc_type: _.get(doc, 'doc_type'),
    source: _.get(doc, 'source'),
    required: _.get(doc, 'required'),
    isBoilerplate: _.get(doc, 'source') === 'standard',
  }));

  return {
    companyId,
    documents,
    deleteDocument,
    updateDocument,
    createDocument,
  };
};

export function OnboardingDocumentsTab() {
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newDocRequired, setNewDocRequired] = useState(false);

  const { companyId, documents, deleteDocument, updateDocument, createDocument } =
    useDocumentOperations();

  const createMethods = useForm<DocumentFormData>({
    defaultValues: { name: '' },
  });

  const editMethods = useForm<DocumentFormData>({
    defaultValues: { name: '' },
  });

  const { handleSubmit: handleCreateSubmit, reset: resetCreate, watch } = createMethods;
  const { handleSubmit: handleEditSubmit, reset: resetEdit, watch: watchEdit } = editMethods;

  const watchedName = watch('name');
  const editFormData = watchEdit();

  const handleCreateDocument = handleCreateSubmit(async (data) => {
    try {
      await createDocument({
        companyId,
        document_setting: {
          name: _.get(data, 'name', ''),
          required: newDocRequired,
        },
      }).unwrap();

      toast.success('Document created successfully');
      setDialogOpen(false);
      resetCreate();
      setNewDocRequired(false);
    } catch (error: any) {
      const baseError = _.get(error, 'data.errors.name[0]', 'Failed to create document');
      const errorMessage = baseError.includes('has already been taken')
        ? `"${_.get(data, 'name', '')}" ${baseError}`
        : baseError;
      toast.error(errorMessage);
    }
  });

  const handleEditClick = (doc: Document) => {
    setEditingDoc(doc);
    resetEdit({ name: _.get(doc, 'name', '') });
  };

  const handleSaveEdit = handleEditSubmit(async (data) => {
    if (!editingDoc) return;

    try {
      await updateDocument({
        companyId,
        documentId: _.toNumber(_.get(editingDoc, 'id')),
        document_setting: {
          name: _.get(data, 'name', ''),
          required: _.get(editingDoc, 'required', false),
        },
      }).unwrap();

      toast.success('Document updated successfully');
      setEditingDoc(null);
      resetEdit();
    } catch (error: any) {
      const baseError = _.get(error, 'data.errors.name[0]', 'Failed to update document');
      const errorMessage = baseError.includes('has already been taken')
        ? `"${_.get(data, 'name', '')}" ${baseError}`
        : baseError;
      toast.error(errorMessage);
    }
  });

  const handleCancelEdit = () => {
    setEditingDoc(null);
    resetEdit();
  };

  const handleDeleteDocument = async (doc: Document) => {
    try {
      await deleteDocument({
        companyId,
        documentId: _.toNumber(_.get(doc, 'id')),
      }).unwrap();

      toast.success('Document deleted successfully');
    } catch (error: any) {
      const errorMessage = _.get(error, 'data.message', 'Failed to delete document');
      toast.error(errorMessage);
    }
  };

  const hasEditChanges = editingDoc
    ? !_.isEmpty(
        getFormChanges({
          defaultValues: { name: _.get(editingDoc, 'name', '') },
          formValues: editFormData,
        })
      )
    : false;

  const isCreateDisabled = !_.trim(watchedName);
  const isSaveDisabled = !hasEditChanges || !_.trim(_.get(editFormData, 'name', ''));

  return (
    <Stack spacing={4}>
      <DocumentHeader onAddClick={() => setDialogOpen(true)} />

      <DocumentTable
        documents={documents}
        editingDoc={editingDoc}
        editMethods={editMethods}
        onEditClick={handleEditClick}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
        onDeleteDocument={handleDeleteDocument}
        isSaveDisabled={isSaveDisabled}
      />

      <CreateDocumentDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        methods={createMethods}
        required={newDocRequired}
        onRequiredChange={setNewDocRequired}
        onSubmit={handleCreateDocument}
        isDisabled={isCreateDisabled}
      />
    </Stack>
  );
}

// ----------------------------------------------------------------------

interface DocumentHeaderProps {
  onAddClick: () => void;
}

function DocumentHeader({ onAddClick }: Readonly<DocumentHeaderProps>) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography variant="h5">Onboarding Documents</Typography>
      <Button
        variant="contained"
        startIcon={<Iconify icon="solar:add-circle-bold" />}
        onClick={onAddClick}
      >
        Add Document
      </Button>
    </Stack>
  );
}

// ----------------------------------------------------------------------

interface DocumentTableProps {
  documents: Document[];
  editingDoc: Document | null;
  editMethods: any;
  onEditClick: (doc: Document) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteDocument: (doc: Document) => void;
  isSaveDisabled: boolean;
}

function DocumentTable({
  documents,
  editingDoc,
  editMethods,
  onEditClick,
  onSaveEdit,
  onCancelEdit,
  onDeleteDocument,
  isSaveDisabled,
}: Readonly<DocumentTableProps>) {
  return (
    <Card>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Document Name</TableCell>
              <TableCell align="center">Type</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {_.map(documents, (doc) => (
              <DocumentRow
                key={_.get(doc, 'id')}
                doc={doc}
                isEditing={_.get(editingDoc, 'id') === _.get(doc, 'id')}
                editMethods={editMethods}
                onEditClick={onEditClick}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onDeleteDocument={onDeleteDocument}
                isSaveDisabled={isSaveDisabled}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}

// ----------------------------------------------------------------------

interface DocumentRowProps {
  doc: Document;
  isEditing: boolean;
  editMethods: any;
  onEditClick: (doc: Document) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteDocument: (doc: Document) => void;
  isSaveDisabled: boolean;
}

function DocumentRow({
  doc,
  isEditing,
  editMethods,
  onEditClick,
  onSaveEdit,
  onCancelEdit,
  onDeleteDocument,
  isSaveDisabled,
}: Readonly<DocumentRowProps>) {
  const isCustom = _.get(doc, 'source') !== 'standard';
  const docName = _.get(doc, 'name', '');
  const isLongName = _.size(docName) > 50;

  return (
    <TableRow>
      <TableCell>
        {isEditing ? (
          <FormProvider {...editMethods}>
            <Stack direction="row" spacing={1} alignItems="center">
              <RHFTextField
                name="name"
                size="small"
                sx={{ '& .MuiInputBase-root': { fontSize: '0.875rem' } }}
              />
              <IconButton
                onClick={onSaveEdit}
                color="primary"
                size="small"
                disabled={isSaveDisabled}
              >
                <Iconify icon="solar:check-circle-bold" />
              </IconButton>
              <IconButton onClick={onCancelEdit} size="small">
                <Iconify icon="solar:close-circle-bold" />
              </IconButton>
            </Stack>
          </FormProvider>
        ) : (
          <Tooltip title={isLongName ? docName : ''} arrow>
            <Typography
              variant="subtitle2"
              onClick={isCustom ? () => onEditClick(doc) : undefined}
              sx={{
                cursor: isCustom ? 'pointer' : 'default',
                maxWidth: '300px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                '&:hover': isCustom
                  ? {
                      backgroundColor: 'action.hover',
                      borderRadius: 1,
                      px: 1,
                      py: 0.5,
                    }
                  : {},
              }}
            >
              {docName}
            </Typography>
          </Tooltip>
        )}
      </TableCell>

      <TableCell align="center">
        <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
          {_.get(doc, 'source') === 'standard' ? 'Boilerplate' : 'Custom'}
        </Typography>
      </TableCell>

      <TableCell align="right">
        <IconButton
          onClick={() => onDeleteDocument(doc)}
          color="error"
          size="small"
          disabled={!isCustom}
        >
          <Iconify icon="solar:trash-bin-trash-bold" />
        </IconButton>
      </TableCell>
    </TableRow>
  );
}

// ----------------------------------------------------------------------

interface CreateDocumentDialogProps {
  open: boolean;
  onClose: () => void;
  methods: any;
  required: boolean;
  onRequiredChange: (required: boolean) => void;
  onSubmit: () => void;
  isDisabled: boolean;
}

function CreateDocumentDialog({
  open,
  onClose,
  methods,
  required,
  onRequiredChange,
  onSubmit,
  isDisabled,
}: Readonly<CreateDocumentDialogProps>) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Iconify icon="solar:pen-bold" sx={{ color: 'primary.main' }} />
          <Typography variant="h6">Add New Document</Typography>
        </Stack>
      </DialogTitle>

      <FormProvider {...methods}>
        <DialogContent sx={{ pb: 1 }}>
          <Stack spacing={3} marginTop={1}>
            <RHFTextField
              name="name"
              label="Document Name"
              placeholder="Enter document name"
              helperText="Provide a clear, descriptive name for the document"
            />

            <FormControlLabel
              control={
                <Switch
                  checked={required}
                  onChange={(e) => onRequiredChange(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Stack>
                  <Typography variant="body2" fontWeight={500}>
                    Required Document
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Mark as mandatory for onboarding process
                  </Typography>
                </Stack>
              }
              sx={{ alignItems: 'flex-start', ml: 0 }}
            />
          </Stack>
        </DialogContent>
      </FormProvider>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Cancel
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={isDisabled}>
          Create
        </Button>
      </DialogActions>
    </Dialog>
  );
}
