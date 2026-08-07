import { RHFTextField } from '../hook-form';

import type { RHFTextFieldProps } from '../hook-form';

// ----------------------------------------------------------------------

export type CustomRHFTextFieldProps = RHFTextFieldProps & {
  disableClipboard?: boolean;
  extraKeys?: string[];
};

export function CustomRHFTextField({
  slotProps,
  type = 'text',
  disableClipboard = false,
  extraKeys = [],
  ...other
}: CustomRHFTextFieldProps) {
  const isNumberType = type === 'number';

  return (
    <RHFTextField
      type={type}
      slotProps={{
        ...slotProps,
        ...(isNumberType && {
          input: {
            ...slotProps?.input,
            onKeyDown: (e) => {
              const allowedKeys = [
                'Backspace',
                'Delete',
                'ArrowLeft',
                'ArrowRight',
                'Tab',
                'Home',
                'End',
                ...extraKeys,
              ];
              const isShortcut = e.ctrlKey || e.metaKey;
              const isAllowedShortcut = ['a', 'v', 'c', 'x'].includes(e.key.toLowerCase());
              if (!/^\d$/.test(e.key) && !allowedKeys.includes(e.key)) {
                if (!(isShortcut && isAllowedShortcut)) {
                  e.preventDefault();
                }
              }
            },
            onPaste: (e) => {
              if (disableClipboard) e.preventDefault();
            },
            onCopy: (e) => {
              if (disableClipboard) e.preventDefault();
            },
            onCut: (e) => {
              if (disableClipboard) e.preventDefault();
            },
          },
        }),
      }}
      {...other}
    />
  );
}
