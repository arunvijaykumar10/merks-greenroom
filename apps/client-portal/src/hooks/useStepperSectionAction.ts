import { useEffect } from 'react';

import { globalStepperRegistry } from 'src/utils/globalStepperRegistry';

export const useStepperSectionAction = (
  stepperType: string,
  stepKey: string,
  action: () => Promise<{ success: boolean }>
) => {
  useEffect(() => {
    globalStepperRegistry.registerSectionAction(stepperType, stepKey, action);

    return () => {
      globalStepperRegistry.unregisterSectionAction(stepperType, stepKey);
    };
  }, [stepperType, stepKey, action]);
};
