import type { OnBoardingDocsRequest } from 'src/pages/admin/payees/types';
import type { DocumentConfig } from 'src/sections/admin/payees/utils/generateDocumentsByPayeeType';
import type { SingleDocumentFormData } from 'src/sections/admin/payees/utils/schemas/documentSchema';

import _ from 'lodash';
import dayjs from 'dayjs';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, useEffect, useCallback } from 'react';

import { Stack, Button, Tooltip, TableRow, TableCell, IconButton, Typography } from '@mui/material';

import { fDate } from 'src/utils/format-time';
import { downloadByUrl } from 'src/utils/download';
import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import {
  useDeletePayeeOnboardingDocMutation,
  useCreatePayeeOnboardingDocsMutation,
  useUpdatePayeeOnboardingDocsMutation,
} from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { Form } from 'src/components/hook-form';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { DocumentUploadField } from 'src/components/form-fields';

import { createSingleDocumentSchema } from 'src/sections/admin/payees/utils/schemas/documentSchema';

import { useAuthContext } from 'src/auth/hooks';

interface PayeeDocumentRowProps {
  docKey: string;
  doc: DocumentConfig;
  isEditing: boolean;
  payeeId: number;
  onToggleEdit: (key: string) => void;
  onEditComplete: (documentKey?: string) => void;
  isParentLoading?: boolean;
  updatingDocumentKey?: string | null;
}

export const PayeeDocumentRow = ({
  docKey,
  doc,
  isEditing,
  payeeId,
  onToggleEdit,
  onEditComplete,
  isParentLoading = false,
  updatingDocumentKey = null,
}: PayeeDocumentRowProps) => {
  const { user } = useAuthContext();
  const currentCompanyId = useSelector(selectCurrentCompanyId);
  const [createDocument] = useCreatePayeeOnboardingDocsMutation();
  const [updateDocument] = useUpdatePayeeOnboardingDocsMutation();
  const [deleteDocument] = useDeletePayeeOnboardingDocMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const singleDocSchema = useMemo(() => createSingleDocumentSchema(), []);

  const methods = useForm<SingleDocumentFormData>({
    resolver: zodResolver(singleDocSchema),
    mode: 'onChange',
    defaultValues: doc,
  });

  const { reset } = methods;

  const defaultValues = useMemo(() => doc, [doc]);

  useEffect(() => reset(defaultValues), [reset, defaultValues]);

  const handleSave = useCallback(
    async (data: SingleDocumentFormData) => {
      if (isSubmitting || !currentCompanyId) return;

      try {
        setIsSubmitting(true);
        const docData = data;

        if (!docData.document) {
          toast.error('Please upload a document');
          return;
        }

        const isCustom = docData.key?.includes('custom');
        const payload: OnBoardingDocsRequest = {
          document_category: 'payee_tax_form',
          document_type: isCustom ? 'custom' : docData.key || '',
          signed_at: docData.signed_at || String(dayjs()),
          file: docData.document,
          ...(isCustom && docData.doc_title && { title: docData.doc_title }),
        };

        if (docData.id) {
          await updateDocument({
            company_id: currentCompanyId,
            payee_id: payeeId,
            document_id: _.toNumber(docData.id),
            document: payload,
          }).unwrap();
        } else {
          await createDocument({
            company_id: currentCompanyId,
            payee_id: payeeId,
            documents: [payload],
          }).unwrap();
        }

        onEditComplete(docKey);
        reset({ document: null });
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      payeeId,
      reset,
      createDocument,
      updateDocument,
      onEditComplete,
      isSubmitting,
      docKey,
      currentCompanyId,
    ]
  );

  const handleDocumentUpload = useCallback(() => {
    if (isSubmitting || isDeleting) return;

    methods.setValue('signed_at', String(dayjs()), { shouldDirty: true });
    methods.setValue('uploaded_by', user?.user?.full_name || '', { shouldDirty: true });
    methods.handleSubmit(handleSave)();
  }, [methods, user, handleSave, isSubmitting, isDeleting]);

  const handleDownload = useCallback((fileUrl: string) => {
    const fileName = fileUrl.split('/').pop() || 'document';
    downloadByUrl(fileUrl, fileName);
  }, []);

  const handleDeleteClick = useCallback(() => {
    setShowDeleteDialog(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (isSubmitting || isDeleting || !doc.id || !currentCompanyId) return;

    setIsDeleting(true);
    setShowDeleteDialog(false);
    try {
      await deleteDocument({
        company_id: currentCompanyId,
        payee_id: payeeId,
        document_id: _.toNumber(doc.id),
      }).unwrap();
      onEditComplete(docKey);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  }, [
    doc.id,
    payeeId,
    deleteDocument,
    onEditComplete,
    isSubmitting,
    isDeleting,
    docKey,
    currentCompanyId,
  ]);

  const getSignedAtDisplay = () => {
    if (isEditing) {
      const signedAt = methods.watch('signed_at');
      return signedAt ? fDate(signedAt, 'MMM DD, YYYY, h:mm:A') : '-';
    }
    return doc.signed_at ? fDate(doc.signed_at, 'MMM DD, YYYY, h:mm:A') : '-';
  };

  const isLoading = isSubmitting || isDeleting;
  const showDocumentLoading =
    isParentLoading && !doc.document && !isEditing && !isLoading && updatingDocumentKey === docKey;

  const renderDocumentActions = () => {
    if (showDocumentLoading) {
      return (
        <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
          <Iconify icon="eos-icons:loading" sx={{ color: 'text.secondary' }} />
          <Typography variant="body2" color="text.secondary">
            Loading...
          </Typography>
        </Stack>
      );
    }

    if (isEditing || !doc.document) {
      return (
        <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
          <Form methods={methods}>
            <DocumentUploadField
              name="document"
              extraActions={handleDocumentUpload}
              onDelete={handleDeleteClick}
              disabled={isLoading}
              size="small"
            />
          </Form>
          {doc.document && (
            <Tooltip title="Cancel">
              <IconButton size="small" onClick={() => onToggleEdit(docKey)} disabled={isLoading}>
                <Iconify icon="eva:close-outline" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      );
    }

    return (
      <Stack direction="row" spacing={1} justifyContent="center">
        <Tooltip title="Download">
          <IconButton
            size="small"
            onClick={() => doc.document && handleDownload(doc.document)}
            disabled={!doc.document || isLoading}
          >
            <Iconify icon="solar:download-bold" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Edit">
          <IconButton size="small" onClick={() => onToggleEdit(docKey)} disabled={isLoading}>
            <Iconify icon="solar:pen-bold" />
          </IconButton>
        </Tooltip>
        {doc.id && (
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={handleDeleteClick} disabled={isLoading}>
              <Iconify icon={isDeleting ? 'solar:restart-bold' : 'solar:trash-bin-trash-bold'} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    );
  };

  return (
    <>
      <TableRow>
        <TableCell sx={{ verticalAlign: 'middle' }}>
          <Typography variant="body2" sx={{ textTransform: 'capitalize', fontWeight: 500 }}>
            {_.startCase(doc.doc_title)}
          </Typography>
        </TableCell>
        <TableCell sx={{ verticalAlign: 'middle' }}>{getSignedAtDisplay()}</TableCell>
        <TableCell sx={{ verticalAlign: 'middle', display: { xs: 'none', sm: 'table-cell' } }}>
          {isEditing ? methods.watch('uploaded_by') || '-' : doc.uploaded_by || '-'}
        </TableCell>
        <TableCell align="center" sx={{ verticalAlign: 'middle', minWidth: 250 }}>
          {renderDocumentActions()}
        </TableCell>
      </TableRow>

      <ConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="Delete Document"
        content="Are you sure you want to delete this document? This action cannot be undone."
        action={
          <Button onClick={handleConfirmDelete} color="error" variant="contained">
            Delete
          </Button>
        }
      />
    </>
  );
};
