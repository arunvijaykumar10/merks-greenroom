import type { PayeeUnionConfig } from 'src/pages/admin/payees/types';

export interface UnionConfigResult {
  previousUnionConfig: PayeeUnionConfig | undefined;
  currentUnionConfig: PayeeUnionConfig | undefined;
}

/**
 * Identifies current and previous union configs
 * Current config: effective_end_date is null
 * Previous config: effective_end_date is not null
 * @param unionConfigs - Array of union configurations
 * @returns Object containing previous config and current config
 */

export const getPreviousAndCurrentUnionConfigs = (
  unionConfigs?: PayeeUnionConfig[]
): UnionConfigResult => {
  if (!unionConfigs?.length) {
    return {
      previousUnionConfig: undefined,
      currentUnionConfig: undefined,
    };
  }
  const currentUnionConfig = unionConfigs.find((config) => config.effective_end_date === null);
  const previousUnionConfig = unionConfigs.find((config) => config.effective_end_date !== null);

  return {
    previousUnionConfig,
    currentUnionConfig,
  };
};
