import type { PayeeDataType } from 'src/pages/admin/payees/types';
import type { CustomDocument } from 'src/pages/common/companies/types';

import { generateDocumentsByPayeeType } from '../generateDocumentsByPayeeType';

import type { Dictionary, DocumentConfig } from '../generateDocumentsByPayeeType';

interface GetDocumentDefaultValuesProps {
  payeeData?: PayeeDataType;
  customDocuments?: CustomDocument[];
}

export const getDocumentDefaultValues = ({
  payeeData,
  customDocuments = [],
}: GetDocumentDefaultValuesProps = {}): Dictionary<DocumentConfig> => {
  if (!payeeData) {
    return {};
  }

  return generateDocumentsByPayeeType({
    payeeData,
    customDocs: customDocuments,
  });
};
