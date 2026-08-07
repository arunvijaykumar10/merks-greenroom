import type { Dictionary, DocumentConfig } from '../generateDocumentsByPayeeType';

export const getDocumentsDefaultValues = (
  documents?: Dictionary<DocumentConfig>
): Dictionary<DocumentConfig> => {
  if (!documents) {
    return {};
  }
  return documents;
};
