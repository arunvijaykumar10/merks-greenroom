type SectionAction = () => Promise<{ success: boolean }>;

interface StepperRegistry {
  [stepperType: string]: {
    [stepKey: string]: SectionAction;
  };
}

class GlobalStepperRegistry {
  private registry: StepperRegistry = {};

  registerSectionAction(stepperType: string, stepKey: string, action: SectionAction) {
    if (!this.registry[stepperType]) {
      this.registry[stepperType] = {};
    }
    this.registry[stepperType][stepKey] = action;
  }

  unregisterSectionAction(stepperType: string, stepKey: string) {
    if (this.registry[stepperType]) {
      delete this.registry[stepperType][stepKey];
    }
  }

  async executeSectionAction(stepperType: string, stepKey: string): Promise<{ success: boolean }> {
    const action = this.registry[stepperType]?.[stepKey];
    if (action) {
      return await action();
    }
    return { success: true }; // Default success if no action registered
  }

  clearStepper(stepperType: string) {
    delete this.registry[stepperType];
  }
}

export const globalStepperRegistry = new GlobalStepperRegistry();
