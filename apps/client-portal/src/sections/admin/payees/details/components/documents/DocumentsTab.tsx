import type {
  Dictionary,
  DocumentConfig,
} from 'src/sections/admin/payees/utils/generateDocumentsByPayeeType';

import _ from 'lodash';
import { useSelector } from 'react-redux';
import { useRef, useMemo, useState, useEffect, forwardRef, useImperativeHandle } from 'react';

import { Stack, Skeleton } from '@mui/material';

import { selectCurrentCompanyId } from 'src/redux/slice/selectors';
import { useGetCustomDocumentsQuery } from 'src/pages/common/companies/api';
import { useGetPayeeQuery, useGetPayeeDocumentsQuery } from 'src/pages/admin/payees/api';

import { getDocumentDefaultValues } from 'src/sections/admin/payees/utils/defaultValues/getDocumentDefaultValues';

import { TabContentLayout } from '../shared';
import { PayeeDocumentsSection } from './PayeeDocumentsSection';
import { PayeeInviteMessageSection } from './PayeeInviteMessageSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface DocumentsTabProps {
  payeeId: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
}

export const DocumentsTab = forwardRef<TabRef, DocumentsTabProps>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
    },
    ref
  ) => {
    const requiredDocumentsRef = useRef<TabSectionRef>(null);
    const optionalDocumentsRef = useRef<TabSectionRef>(null);
    const [updatingDocumentKey, setUpdatingDocumentKey] = useState<string | null>(null);
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const { data: payeeData, isLoading: isLoadingPayee } = useGetPayeeQuery(
      {
        company_id: currentCompanyId || 0,
        payee_id: payeeId || 0,
      },
      { skip: !currentCompanyId || !payeeId }
    );

    const { data: payeeDocuments = [], isFetching: isFetchingDocs } = useGetPayeeDocumentsQuery(
      { company_id: currentCompanyId || 0, payee_id: payeeId || 0 },
      { skip: !payeeId || !currentCompanyId }
    );

    const { data: customDocuments, isLoading: isLoadingCustomDocs } = useGetCustomDocumentsQuery(
      currentCompanyId || 0,
      {
        skip: !currentCompanyId,
      }
    );

    const isLoading = isLoadingPayee || isLoadingCustomDocs;
    const isRefetching = isFetchingDocs && !!payeeData?.data;

    const { requiredDocuments, optionalDocuments } = useMemo(() => {
      if (!payeeData?.data?.payee || !customDocuments) {
        return { requiredDocuments: {}, optionalDocuments: {} };
      }

      // Use documents from dedicated endpoint if available, otherwise from payee data
      const documentsToUse = payeeDocuments || payeeData.data.payee.onboarding_documents || [];

      const payeeDataWithUpdatedDocs = {
        ...payeeData.data,
        payee: {
          ...payeeData.data.payee,
          id: payeeData.data.payee.id,
          payee_type: payeeData.data.payee.payee_type,
          onboarding_documents: documentsToUse,
        },
      };

      const allDocuments = getDocumentDefaultValues({
        payeeData: payeeDataWithUpdatedDocs,
        customDocuments: customDocuments || [],
      });

      const required: Dictionary<DocumentConfig> = {};
      const optional: Dictionary<DocumentConfig> = {};

      _.forEach(allDocuments, (doc, key) => {
        if (doc.is_fixed) {
          required[key] = doc;
        } else {
          optional[key] = doc;
        }
      });

      return { requiredDocuments: required, optionalDocuments: optional };
    }, [payeeData?.data, payeeDocuments, customDocuments]);

    // Clear updating state when document data is available
    useEffect(() => {
      if (!isFetchingDocs && updatingDocumentKey) {
        // Check if the updating document now has data
        const allDocs = { ...requiredDocuments, ...optionalDocuments };
        const updatingDoc = allDocs[updatingDocumentKey];
        if (updatingDoc?.document) {
          setUpdatingDocumentKey(null);
        }
      }
    }, [isFetchingDocs, updatingDocumentKey, requiredDocuments, optionalDocuments]);

    useImperativeHandle(ref, () => ({
      validate: async () => {
        const refs = [requiredDocumentsRef.current, optionalDocumentsRef.current];
        const results = await Promise.all(
          refs.map(async (sectionRef) => {
            if (!sectionRef) return true;
            return await sectionRef.validate();
          })
        );
        return results.every(Boolean);
      },
      submit: async (targetPayeeId?: number) => {
        const refs = [requiredDocumentsRef.current, optionalDocumentsRef.current];

        for (const sectionRef of refs) {
          if (sectionRef?.isEditing()) {
            await sectionRef.submit(targetPayeeId);
          }
        }
      },
      getUnsavedSections: () => {
        const sections: string[] = [];
        if (requiredDocumentsRef.current?.isEditing()) sections.push('Mandatory Documents');
        if (optionalDocumentsRef.current?.isEditing()) sections.push('Additional Documents');
        return sections;
      },
    }));

    if (isLoading) {
      return (
        <TabContentLayout>
          <Stack spacing={3}>
            <Stack spacing={2}>
              <Skeleton variant="text" width={200} height={32} />
              <Skeleton variant="rounded" height={120} />
            </Stack>
            <Stack spacing={2}>
              <Skeleton variant="text" width={200} height={32} />
              <Skeleton variant="rounded" height={120} />
            </Stack>
          </Stack>
        </TabContentLayout>
      );
    }

    return (
      <TabContentLayout>
        <Stack spacing={3}>
          <PayeeDocumentsSection
            ref={requiredDocumentsRef}
            title="Mandatory Documents"
            documents={requiredDocuments}
            payeeId={payeeId}
            isLoading={Boolean(isRefetching)}
            updatingDocumentKey={updatingDocumentKey}
            onDocumentUpdate={setUpdatingDocumentKey}
          />
          {_.size(optionalDocuments) > 0 && (
            <PayeeDocumentsSection
              ref={optionalDocumentsRef}
              title="Additional Documents"
              documents={optionalDocuments}
              payeeId={payeeId}
              isLoading={Boolean(isRefetching)}
              updatingDocumentKey={updatingDocumentKey}
              onDocumentUpdate={setUpdatingDocumentKey}
            />
          )}
          <PayeeInviteMessageSection payeeId={payeeId} />
        </Stack>
      </TabContentLayout>
    );
  }
);
