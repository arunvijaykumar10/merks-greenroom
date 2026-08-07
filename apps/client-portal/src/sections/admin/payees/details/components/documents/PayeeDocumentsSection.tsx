import type {
  Dictionary,
  DocumentConfig,
} from 'src/sections/admin/payees/utils/generateDocumentsByPayeeType';

import _ from 'lodash';
import { useSelector } from 'react-redux';
import { useMemo, useState, forwardRef, useCallback, useImperativeHandle } from 'react';

import {
  Table,
  Button,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableContainer,
} from '@mui/material';

import { getApiErrorMessage } from 'src/utils/getApiErrorMessage';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useDeletePayeeOnboardingDocMutation } from 'src/pages/admin/payees/api';

import { toast } from 'src/components/snackbar';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { SectionLayout } from '../shared';
import { PayeeDocumentRow } from './PayeeDocumentRow';

interface PayeeDocumentsSectionProps {
  title?: string;
  documents?: Dictionary<DocumentConfig>;
  payeeId: number;
  isLoading?: boolean;
  updatingDocumentKey?: string | null;
  onDocumentUpdate?: (documentKey: string) => void;
}

import type { TabSectionRef } from '../shared/types';

export const PayeeDocumentsSection = forwardRef<TabSectionRef, PayeeDocumentsSectionProps>(
  (
    {
      title = 'Documents',
      documents,
      payeeId,
      isLoading = false,
      updatingDocumentKey = null,
      onDocumentUpdate,
    },
    ref
  ) => {
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const [editingRows, setEditingRows] = useState<Set<string>>(new Set());
    const [deleteTarget, setDeleteTarget] = useState<{ key: string; id: number } | null>(null);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

    const [deleteDocument] = useDeletePayeeOnboardingDocMutation();

    const handleToggleEdit = useCallback((key: string) => {
      setEditingRows((prev) => {
        const newSet = new Set(prev);
        if (prev.has(key)) {
          newSet.delete(key);
        } else {
          newSet.add(key);
        }
        return newSet;
      });
    }, []);

    const documentsList = useMemo(() => _.values(documents), [documents]);

    const handleDeleteConfirm = useCallback(async () => {
      if (!deleteTarget || !currentCompanyId) return;

      try {
        await deleteDocument({
          company_id: currentCompanyId,
          payee_id: payeeId,
          document_id: deleteTarget.id,
        }).unwrap();
        setConfirmDeleteOpen(false);
        setDeleteTarget(null);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    }, [payeeId, deleteTarget, deleteDocument, currentCompanyId]);

    const handleDeleteCancel = useCallback(() => {
      setConfirmDeleteOpen(false);
      setDeleteTarget(null);
    }, []);

    const handleEditComplete = useCallback(
      (key: string, documentKey?: string) => {
        setEditingRows((prev) => {
          const newSet = new Set(prev);
          newSet.delete(key);
          return newSet;
        });
        // Pass documentKey to parent if provided
        if (documentKey && onDocumentUpdate) {
          onDocumentUpdate(documentKey);
        }
      },
      [onDocumentUpdate]
    );

    useImperativeHandle(ref, () => ({
      isEditing: () => editingRows.size > 0,
      validate: async () => true,
      submit: async () => {
        setEditingRows(new Set());
      },
    }));

    const renderContent = () => {
      if (!documentsList?.length) {
        return <EmptyContent title="No documents uploaded" sx={{ py: 4 }} />;
      }
      return renderTableView();
    };

    const renderTableView = () => (
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: 800 }}>
          <TableHead>
            <TableRow>
              <TableCell>Document Type</TableCell>
              <TableCell>Signed Date</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Uploaded By</TableCell>
              <TableCell align="center" sx={{ minWidth: 250 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {_.map(documents, (doc, key) => (
              <PayeeDocumentRow
                key={key}
                docKey={key}
                doc={doc}
                isEditing={editingRows.has(key)}
                payeeId={payeeId}
                onToggleEdit={handleToggleEdit}
                onEditComplete={(documentKey) => handleEditComplete(key, documentKey)}
                isParentLoading={isLoading}
                updatingDocumentKey={updatingDocumentKey}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );

    return (
      <>
        <SectionLayout title={title}>{renderContent()}</SectionLayout>

        <ConfirmDialog
          open={confirmDeleteOpen}
          onClose={handleDeleteCancel}
          title="Delete Document"
          content="Are you sure you want to delete this document? This action cannot be undone."
          action={
            <Button variant="contained" color="error" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          }
        />
      </>
    );
  }
);
