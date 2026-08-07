import type { PayeeDataType } from 'src/pages/admin/payees/types';
import type { CustomDocument } from 'src/pages/common/companies/types';

import _ from 'lodash';

export interface DocumentConfig {
  id: number | null;
  key: string;
  is_fixed: boolean;
  doc_title: string;
  document: string | null;
  signed_at: string | null;
  uploaded_by?: string | null;
}

export type Dictionary<T> = Record<string, T>;

export const generateDocumentsByPayeeType = ({
  payeeData,
  customDocs = [],
}: {
  payeeData: PayeeDataType;
  customDocs: CustomDocument[];
}): Dictionary<DocumentConfig> => {
  const payeeType = payeeData?.payee?.payee_type;
  const onBoardingDocs = payeeData?.payee?.onboarding_documents || [];
  const hasChildTrust = !!payeeData?.engagement?.child_trust;
  const hasRepresentatives = !!payeeData?.engagement?.representatives?.length;
  const isDirectDepositPayment =
    payeeData?.payee?.payment_config?.payment_method === 'direct_deposit';

  const replacedIds = new Set(_.map(onBoardingDocs, (d) => d.replaces_document_id).filter(Boolean));
  const latestDocs = _.filter(onBoardingDocs, (d) => !replacedIds.has(d.id));

  let allDocs = _.map(customDocs, (d) => ({
    label: d.name,
    name: d.doc_type,
    fixed: d.required || false,
  }));

  if (payeeType === 'employee') {
    allDocs = _.filter(allDocs, (doc) => doc.name !== 'w9_form');
  } else {
    allDocs = _.filter(
      allDocs,
      (doc) =>
        doc.name === 'w9_form' ||
        doc.name === 'custom' ||
        doc.name === 'direct_deposit_authorization'
    );
  }

  // Remove child_trust_payment_authorization if hasChildTrust is false
  if (hasChildTrust === false) {
    allDocs = _.filter(allDocs, (doc) => doc.name !== 'child_trust_payment_authorization');
  }

  if (!payeeData?.payee?.payment_config?.payment_method || !isDirectDepositPayment) {
    allDocs = _.filter(allDocs, (doc) => doc.name !== 'direct_deposit_authorization');
  }

  // Remove agent_manager_payment_authorization if hasRepresentatives is false
  if (hasRepresentatives === false) {
    allDocs = _.filter(allDocs, (doc) => doc.name !== 'agent_manager_payment_authorization');
  }

  const docs = _.keyBy(
    _.map(allDocs, (doc) => {
      const existingDoc =
        doc.name === 'custom'
          ? _.find(latestDocs, { title: doc.label }) || null
          : _.find(latestDocs, { document_type: doc.name }) || null;
      const isChildTrustDoc = doc.name === 'child_trust_payment_authorization';
      const isRepresentativeDialogDoc = doc.name === 'agent_manager_payment_authorization';

      // Set is_fixed based on payee type and document type
      const isEmployeeRequiredDoc = payeeType === 'employee' && doc.name === 'i9_form';
      const isVendorContractorRequiredDoc = payeeType !== 'employee' && doc.name === 'w9_form';
      const isDirectDepositRequiredDoc =
        isDirectDepositPayment && doc.name === 'direct_deposit_authorization';

      const shouldBeFixed =
        doc.fixed ||
        isChildTrustDoc ||
        isEmployeeRequiredDoc ||
        isVendorContractorRequiredDoc ||
        isRepresentativeDialogDoc ||
        isDirectDepositRequiredDoc;

      const documentKey = doc.name === 'custom' ? `custom-${_.kebabCase(doc.label)}` : doc.name;

      return {
        id: existingDoc?.id || null,
        key: documentKey,
        is_fixed: shouldBeFixed,
        doc_title: doc.label,
        document: existingDoc?.file_url || null,
        signed_at: existingDoc?.signed_at || null,
        uploaded_by: existingDoc?.uploaded_by?.name || null,
      };
    }),
    'key'
  );

  return docs;
};
