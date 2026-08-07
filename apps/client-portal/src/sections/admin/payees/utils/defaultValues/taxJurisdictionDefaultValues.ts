import type { UserProfileType, BusinessProfileType } from 'src/pages/common/types';
import type {
  PayeeTaxFormParameter,
  PayeeJurisdictionTaxProfile,
} from 'src/pages/admin/payees/types';

import _ from 'lodash';

const isBooleanSelect = (param?: PayeeTaxFormParameter): boolean =>
  param?.type === 'select' && (param?.options?.length ?? 0) === 2;

export const getTaxJurisdictionDefaultValues = ({
  taxProfile,
  userProfile,
  businessProfile,
}: {
  taxProfile: PayeeJurisdictionTaxProfile;
  userProfile?: UserProfileType;
  businessProfile?: BusinessProfileType;
}): Record<string, unknown> => {
  const profileDefaults: Record<string, unknown> = { id: taxProfile.id };

  if (taxProfile.form_data) {
    _.each(taxProfile.form_data, (item) => {
      if (item.name && item.value !== undefined) {
        profileDefaults[item.name] = item.value;
      }
    });
  }

  _.each(taxProfile.form_parameters, (param) => {
    if (profileDefaults[param.name] !== undefined) return;

    if (param.name === 'federal_ein' && businessProfile?.fein) {
      profileDefaults[param.name] = businessProfile.fein;
    } else if (param.name === 'ssn' && userProfile?.ssn) {
      profileDefaults[param.name] = userProfile.ssn;
    } else if (param.name === 'taxpayer_id_number_type') {
      if (userProfile) {
        profileDefaults[param.name] = 'ssn';
      } else if (businessProfile) {
        profileDefaults[param.name] = 'ein';
      }
    }
  });

  _.each(taxProfile.form_parameters, (param) => {
    if (profileDefaults[param.name] !== undefined) return;

    if (param.depends_on) {
      const dependencyValue = profileDefaults[param.depends_on.name];
      const shouldShow = String(dependencyValue) === String(param.depends_on.value_matches);
      if (!shouldShow) return;
    }

    if (param.value !== null && param.value !== undefined) {
      profileDefaults[param.name] = isBooleanSelect(param) ? String(param.value) : param.value;
    } else if (isBooleanSelect(param) && param.options?.[0]) {
      profileDefaults[param.name] = String(param.options[0].value);
    }
  });

  return profileDefaults;
};
