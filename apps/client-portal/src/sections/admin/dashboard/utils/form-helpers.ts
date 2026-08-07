import type { Company } from 'src/pages/common/companies/types';

import _ from 'lodash';

// Task disabled state helper
export const getTaskDisabledState = (
  task: { title: string; should_require_review?: boolean },
  companyData: Company,
  reviewStatus: string,
  timelineSteps?: Array<{ title: string; status: string }>
) => {
  const chartOfAccountsStatus = _.find(
    timelineSteps,
    (step) => step.title === 'Customize Your Chart of Accounts'
  )?.status;

  const isChartOfAccountsCompleteOrSkipped =
    chartOfAccountsStatus === 'completed' ||
    chartOfAccountsStatus === 'skipped' ||
    !companyData?.has_class_codes;

  const isTaxStep = task.title === 'Review Tax Parameters';
  const primaryAddress = _.some(
    companyData?.addresses,
    (address) =>
      address.address_type === 'primary' &&
      !_.isEmpty(address.address_line_1) &&
      !_.isEmpty(address.city) &&
      !_.isEmpty(address.state) &&
      !_.isEmpty(address.zip_code)
  );
  const hasFEIN = !!companyData.fein;

  return (
    (task.should_require_review && reviewStatus === 'draft') ||
    (task.title === 'Onboard People and Organizations' && !isChartOfAccountsCompleteOrSkipped) ||
    (isTaxStep && (!primaryAddress || !hasFEIN))
  );
};
