export const createCompanyEndPoint = ({ companyId }: { companyId: number }): string =>
  companyId ? `/companies/${companyId}` : '/companies';

export const createBankConfigEndPoint = (): string => '/bank_config';

export const createPayrollConfigEndPoint = (): string => '/payroll_config';

export const createUnionConfigEndPoint = ({ unionId }: { unionId?: number } = {}): string =>
  unionId ? `/company_union_configurations/${unionId}` : '/company_union_configurations';

export const createReviewStatusEndPoint = (): string => '/review_status';

export const createSubmitForReviewEndPoint = (): string => '/submit_for_review';

export const createCostCodesEndPoint = (): string => '/company_cost_code_configs';

export const createTimelineEndPoint = (): string => '/timeline';

export const createDocumentSettingsEndPoint = (): string => '/document_settings';

export const createTaxFilingsEndPoint = (): string => '/tax_filings';

export const createOnboardingStagesEndPoint = ({ stageKey }: { stageKey: string }): string =>
  `/onboarding_stages/${stageKey}/skip`;

export const createBankAuthorizationsEndPoint = (): string => '/bank_authorizations';

export const createFilingAuthorizationsEndPoint = (): string => '/filing_authorizations';
