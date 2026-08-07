import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { useImperativeHandle } from 'react';

export interface FormRef {
  payeeId: number | null;
  submit: () => Promise<void>;
  validate: () => Promise<boolean>;
}

interface UseFormRefParams<T extends FieldValues> {
  ref: React.Ref<FormRef>;
  payeeId?: number;
  methods: UseFormReturn<T>;
  onSubmit: (data: T, targetId?: number) => Promise<void>;
}

export const useFormRef = <T extends FieldValues>({
  ref,
  payeeId,
  methods,
  onSubmit,
}: UseFormRefParams<T>) => {
  useImperativeHandle(ref, () => {
    const refObject = {
      payeeId: payeeId ?? null,
      submit: async () => {
        const currentPayeeId = refObject.payeeId || payeeId;
        if (!currentPayeeId) return;
        await methods.handleSubmit((data) => onSubmit(data, currentPayeeId))();
      },
      validate: async () => methods.trigger(),
    };
    return refObject;
  });
};
