export interface TabSectionRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<void>;
  isEditing: () => boolean;
}

export interface TabRef {
  validate: () => Promise<boolean>;
  submit: (payeeId?: number) => Promise<number | void>;
  getUnsavedSections?: () => string[];
}
