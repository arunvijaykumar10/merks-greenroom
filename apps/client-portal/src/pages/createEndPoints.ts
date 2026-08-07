// Common endpoint creation utilities for parameterized endpoints
export const createCompanyEndPoint = ({ companyId }: { companyId?: number } = {}): string =>
  companyId ? `/companies/${companyId}` : '/companies';

export const createPayeeEndPoint = ({ payeeId }: { payeeId?: number } = {}): string =>
  payeeId ? `/payees/${payeeId}` : '/payees';

export const createUserProfileEndPoint = ({
  userProfileId,
}: { userProfileId?: number } = {}): string =>
  userProfileId ? `/user_profiles/${userProfileId}` : '/user_profiles';

export const createBusinessProfileEndPoint = ({
  businessProfileId,
}: { businessProfileId?: number } = {}): string =>
  businessProfileId ? `/business_profiles/${businessProfileId}` : '/business_profiles';

export const createNotificationEndPoint = ({
  notificationId,
}: { notificationId?: number } = {}): string =>
  notificationId ? `/notifications/${notificationId}` : '/notifications';

export const createCompanyReviewEndPoint = ({ reviewId }: { reviewId?: string } = {}): string =>
  reviewId ? `/company_reviews/${reviewId}` : '/company_reviews';

export const createInviteUserEndPoint = (): string => '/users/invite';

export const createCompanyMemberEndPoint = ({ memberId }: { memberId?: number } = {}): string =>
  memberId ? `/company_members/${memberId}` : '/company_members';

export const createNotificationPreferencesEndPoint = (): string => '/notification_preferences';

export const createWorkLocationEndPoint = ({
  workLocationId,
}: { workLocationId?: number } = {}): string =>
  workLocationId ? `/work_locations/${workLocationId}` : '/work_locations';

export const createInternalPayeeEngagementEndPoint = ({
  engagementId,
}: { engagementId?: number } = {}): string =>
  engagementId ? `/internal_payee_engagement/${engagementId}` : '/internal_payee_engagement';

export const createPayeeUnionConfigsEndPoint = ({
  unionConfigId,
}: { unionConfigId?: number } = {}): string =>
  unionConfigId ? `/union_configs/${unionConfigId}` : '/union_configs';

export const createRepresentativesEndPoint = ({
  representativeId,
}: { representativeId?: number } = {}): string =>
  representativeId ? `/representatives/${representativeId}` : '/representatives';

export const createPayeeChildTrustConfigsEndPoint = ({
  childTrustId,
}: { childTrustId?: number } = {}): string =>
  childTrustId ? `/child_trust_configs/${childTrustId}` : '/child_trust_configs';

export const createPayeePayRatesEndPoint = ({ payRateId }: { payRateId?: number } = {}): string =>
  payRateId ? `/payee/pay_rates/${payRateId}` : '/payee/pay_rates';

export const createPayeeAdjustmentsEndPoint = ({
  adjustmentId,
}: { adjustmentId?: number } = {}): string =>
  adjustmentId ? `/payee/adjustments/${adjustmentId}` : '/payee/adjustments';

export const createDocumentsEndPoint = ({ documentId }: { documentId?: number } = {}): string =>
  documentId ? `/documents/${documentId}` : '/documents';

export const createTaxProfileEndPoint = (): string => '/tax_profile';

export const createTaxProfilesEndPoint = ({ taxProfileId }: { taxProfileId?: number }) =>
  taxProfileId ? `/tax_profiles/${taxProfileId}` : '/tax_profiles';

export const createPaymentConfigEndPoint = (): string => '/payment_config';

export const createExportPdfEndPoint = (): string => '/export_pdf';
