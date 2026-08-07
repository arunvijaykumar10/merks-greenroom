import type { Dayjs } from 'dayjs';

import _ from 'lodash';
import dayjs from 'dayjs';
import { Controller, useFormContext } from 'react-hook-form';
import { useRef, useState, useEffect, useCallback } from 'react';

import { DatePicker } from '@mui/x-date-pickers';
import { Stack, TextField, Typography, IconButton, Autocomplete } from '@mui/material';

import { Iconify } from '../iconify';

import type { RHFDatePickerProps } from '../hook-form';

type DatePartKey = 'month' | 'day' | 'year';
type DateParts = Record<DatePartKey, string>;

interface DateFieldConfig {
  key: DatePartKey;
  label: string;
  maxLength: number;
}

const FIELD_CONFIGS: readonly DateFieldConfig[] = [
  { key: 'month', label: 'MM', maxLength: 2 },
  { key: 'day', label: 'DD', maxLength: 2 },
  { key: 'year', label: 'YYYY', maxLength: 4 },
] as const;

const ALLOWED_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Escape',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

const generateOptions = {
  month: () => _.map(_.range(1, 13), (i) => _.padStart(_.toString(i), 2, '0')),
  day: () => _.map(_.range(1, 32), (i) => _.padStart(_.toString(i), 2, '0')),
  year: (minDate?: Dayjs, maxDate?: Dayjs) => {
    const currentYear = dayjs().year();
    const startYear = minDate?.year() ?? currentYear - 99;
    const endYear = maxDate?.year() ?? currentYear + 100;
    const years = _.map(_.range(startYear, endYear + 1), _.toString);
    return maxDate ? _.reverse(years) : years;
  },
};

const cleanNumericInput = (value: string, maxLength: number): string =>
  _.join(
    _.take(
      _.filter(_.split(value, ''), (char) => /\d/.test(char)),
      maxLength
    ),
    ''
  );

const isCompleteDate = (parts: DateParts): boolean =>
  _.isEqual(_.size(parts.year), 4) &&
  _.isEqual(_.size(parts.month), 2) &&
  _.isEqual(_.size(parts.day), 2);

const useDateParts = (name: string, fieldValue: string) => {
  const [dateParts, setDateParts] = useState<DateParts>(() => {
    if (fieldValue) {
      const parsed = dayjs(fieldValue);
      if (parsed.isValid()) {
        return {
          month: parsed.format('MM'),
          day: parsed.format('DD'),
          year: parsed.format('YYYY'),
        };
      }
    }
    return { month: '', day: '', year: '' };
  });
  const { setValue, trigger } = useFormContext();

  useEffect(() => {
    if (fieldValue) {
      const parsed = dayjs(fieldValue);
      if (parsed.isValid()) {
        const newParts = {
          month: parsed.format('MM'),
          day: parsed.format('DD'),
          year: parsed.format('YYYY'),
        };
        setDateParts(newParts);
      }
    } else {
      setDateParts({ month: '', day: '', year: '' });
    }
  }, [fieldValue]);

  const syncToForm = useCallback(
    (parts: DateParts) => {
      const hasAnyValue = parts.month || parts.day || parts.year;

      if (hasAnyValue) {
        if (isCompleteDate(parts)) {
          const composed = dayjs(`${parts.year}-${parts.month}-${parts.day}`);
          setValue(name, composed.isValid() ? composed.format('YYYY-MM-DD') : 'invalid');
        } else {
          setValue(name, 'incomplete');
        }
      } else {
        setValue(name, '');
      }
      trigger(name);
    },
    [name, setValue, trigger]
  );

  const updateDatePart = useCallback(
    (key: DatePartKey, value: string) => {
      const newParts = { ...dateParts, [key]: value };
      setDateParts(newParts);
      syncToForm(newParts);
    },
    [dateParts, syncToForm]
  );

  return { dateParts, setDateParts, updateDatePart };
};

const validateInputOption = (newValue: string, key: DatePartKey, allOptions: string[]): boolean => {
  const patterns = key === 'year' || newValue.length > 1 ? [newValue] : [newValue, '0' + newValue];
  return patterns.some((pattern) => allOptions.some((option) => option.startsWith(pattern)));
};

const useEventHandlers = (
  updateDatePart: (key: DatePartKey, value: string) => void,
  minDate?: Dayjs,
  maxDate?: Dayjs
) => {
  const handleKeyDown = useCallback(
    (key: DatePartKey) => (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (ALLOWED_KEYS.has(e.key)) return;

      if (e.ctrlKey || e.metaKey) return;

      if (!/\d/.test(e.key)) {
        e.preventDefault();
        return;
      }

      const input = e.target as HTMLInputElement;
      const { value: currentValue, selectionStart, selectionEnd } = input;
      const start = selectionStart ?? 0;
      const end = selectionEnd ?? 0;
      const maxLength = key === 'year' ? 4 : 2;

      if (start === end && currentValue.length >= maxLength) {
        e.preventDefault();
        return;
      }

      const newValue = currentValue.substring(0, start) + e.key + currentValue.substring(end);
      const allOptions =
        key === 'year' ? generateOptions[key](minDate, maxDate) : generateOptions[key]();

      if (!validateInputOption(newValue, key, allOptions)) {
        e.preventDefault();
      }
    },
    [minDate, maxDate]
  );

  const handleInputChange = useCallback(
    (key: DatePartKey, maxLength: number) => (event: any, newInputValue: string) => {
      const cleaned = cleanNumericInput(newInputValue || '', maxLength);
      updateDatePart(key, cleaned);
    },
    [updateDatePart]
  );

  const handleAutocompleteChange = useCallback(
    (key: DatePartKey) => (event: any, newValue: string | null) => {
      if (newValue) {
        updateDatePart(key, newValue);
      }
    },
    [updateDatePart]
  );

  const handleBlur = useCallback(
    (key: DatePartKey) => (event: React.FocusEvent<HTMLInputElement>) => {
      const value = event.target.value;
      if (value.length === 1 && key !== 'year') {
        updateDatePart(key, '0' + value);
      }
    },
    [updateDatePart]
  );

  return { handleKeyDown, handleInputChange, handleAutocompleteChange, handleBlur };
};

interface CalendarPopperProps {
  open: boolean;
  parsed: Dayjs | null;
  anchorRef: React.RefObject<HTMLDivElement>;
  onClose: () => void;
  onChange: (newVal: Dayjs | null, context?: any) => void;
}

function CalendarPopper({
  open,
  parsed,
  anchorRef,
  onClose,
  onChange,
  ...others
}: Readonly<CalendarPopperProps & Omit<RHFDatePickerProps, 'name'>>) {
  const [currentView, setCurrentView] = useState<string>('day');

  if (!open) return null;

  const handleChange = (newVal: Dayjs | null, context?: any) => {
    onChange(newVal, { ...context, view: currentView });
  };

  return (
    <DatePicker
      open={open}
      onClose={onClose}
      value={parsed}
      onChange={handleChange}
      onViewChange={setCurrentView}
      {...others}
      slotProps={{
        textField: { sx: { display: 'none' } },
        popper: {
          anchorEl: anchorRef.current,
          placement: 'bottom-start',
          modifiers: [{ name: 'offset', options: { offset: [0, 8] } }],
        },
        layout: {
          sx: {
            '.MuiPickersLayout-root': {
              width: 400,
              height: 'auto',
              '.MuiDayCalendar-monthHeader': {
                height: 60,
              },
              '.MuiPickersDay-root': {
                fontSize: '1.1rem',
                fontWeight: 500,
              },
              '.MuiPickersCalendarHeader-root': {
                paddingBottom: 2,
              },
              '.MuiYearCalendar-root': {
                width: '100%',
                '.MuiPickersYear-yearButton': {
                  fontSize: '1.2rem',
                  padding: '12px',
                  minWidth: '80px',
                },
              },
            },
          },
        },
      }}
    />
  );
}

export function SegmentedDatePicker({
  name,
  label,
  disabled,
  backgroundColor,
  fullWidth,
  minDate,
  maxDate,
  disableFuture,
  holidayWarning,
  ...other
}: RHFDatePickerProps & {
  backgroundColor?: string;
  fullWidth?: boolean;
  minDate?: Dayjs;
  maxDate?: Dayjs;
  disableFuture?: boolean;
  holidayWarning?: string | null;
}) {
  const { control, setValue, watch } = useFormContext();
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);

  const fieldValue = watch(name);
  const effectiveMaxDate = disableFuture ? dayjs() : maxDate;
  const { dateParts, setDateParts, updateDatePart } = useDateParts(name, fieldValue);
  const { handleKeyDown, handleInputChange, handleAutocompleteChange, handleBlur } =
    useEventHandlers(updateDatePart, minDate, effectiveMaxDate);

  const filterOptions = useCallback((options: string[], inputValue: string, key: DatePartKey) => {
    if (inputValue.length === 1 && key !== 'year') {
      return options.filter(
        (option) => option.startsWith('0' + inputValue) || option.startsWith(inputValue)
      );
    }
    return options.filter((option) => option.startsWith(inputValue));
  }, []);

  const getFieldOptions = useCallback(
    (key: DatePartKey, inputValue?: string) => {
      const allOptions =
        key === 'year' ? generateOptions[key](minDate, effectiveMaxDate) : generateOptions[key]();

      if (!inputValue || inputValue.trim() === '') {
        return allOptions;
      }

      return filterOptions(allOptions, inputValue, key);
    },
    [minDate, effectiveMaxDate, filterOptions]
  );

  const handlePickerSelect = useCallback(
    (newVal: Dayjs | null, context?: any) => {
      if (newVal?.isValid()) {
        const updated = {
          month: newVal.format('MM'),
          day: newVal.format('DD'),
          year: newVal.format('YYYY'),
        };
        setDateParts(updated);
        setValue(name, newVal.format('YYYY-MM-DD'));

        if (context?.view !== 'year') {
          setOpen(false);
        }
      }
    },
    [name, setValue, setDateParts]
  );

  const getContainerSx = useCallback(
    (hasError: boolean) => ({
      p: 0.9,
      border: '1px solid',
      borderColor: hasError ? 'error.main' : 'divider',
      borderRadius: 2,
      position: 'relative',
    }),
    []
  );

  const getLabelSx = useCallback(
    (hasError: boolean) => ({
      position: 'absolute',
      top: -10,
      left: 16,
      px: 1,
      backgroundColor: backgroundColor || 'background.paper',
      color: hasError ? 'error.main' : 'text.secondary',
    }),
    [backgroundColor]
  );

  return (
    <Controller
      name={name}
      control={control}
      defaultValue={fieldValue || ''}
      rules={{
        validate: (val) => {
          if (!val || val === '') return 'Date required';
          if (val === 'incomplete') return 'Please complete all date fields';
          if (val === 'invalid') return 'Invalid date';
          return dayjs(val, 'YYYY-MM-DD', true).isValid() || 'Invalid date';
        },
      }}
      render={({ field, fieldState: { error } }) => {
        const parsed = field.value ? dayjs(field.value, 'YYYY-MM-DD', true) : null;

        return (
          <Stack direction="column" sx={{ width: fullWidth ? '100%' : 'auto' }}>
            <Stack sx={getContainerSx(!!error)}>
              {label && (
                <Typography variant="subtitle2" sx={getLabelSx(!!error)} component="div">
                  {label}
                </Typography>
              )}

              <Stack ref={anchorRef} direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
                {_.map(FIELD_CONFIGS, ({ key, label: fieldLabel, maxLength }) => (
                  <Stack key={key} sx={{ position: 'relative', flex: key === 'year' ? 2 : 1 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        position: 'absolute',
                        top: -8,
                        right: 8,
                        fontSize: '0.75rem',
                        color: 'text.secondary',
                        backgroundColor: backgroundColor || 'background.paper',
                        px: 0.5,
                        zIndex: 1,
                      }}
                    >
                      {fieldLabel}
                    </Typography>
                    <Autocomplete
                      options={getFieldOptions(key, dateParts[key])}
                      value={dateParts[key] || ''}
                      freeSolo
                      disableClearable
                      size="small"
                      disabled={disabled}
                      onInputChange={handleInputChange(key, maxLength)}
                      onChange={handleAutocompleteChange(key)}
                      slotProps={{
                        popper: {
                          sx: {
                            '& .MuiPaper-root': {
                              width: key === 'year' ? '120px' : '80px',
                            },
                          },
                        },
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          error={!!error}
                          disabled={disabled}
                          placeholder={fieldLabel}
                          onKeyDown={handleKeyDown(key)}
                          onBlur={handleBlur(key)}
                          slotProps={{
                            htmlInput: {
                              ...params.inputProps,
                              inputMode: 'numeric',
                              maxLength,
                              pattern: '[0-9]*',
                            },
                          }}
                        />
                      )}
                    />
                  </Stack>
                ))}

                <IconButton
                  onClick={() => setOpen(true)}
                  disabled={disabled}
                  sx={{ color: error ? 'error.main' : 'inherit' }}
                >
                  <Iconify icon="heroicons:calendar-days" width={30} />
                </IconButton>
              </Stack>

              <CalendarPopper
                open={open}
                parsed={parsed}
                anchorRef={anchorRef}
                onClose={() => setOpen(false)}
                onChange={handlePickerSelect}
                minDate={minDate}
                maxDate={effectiveMaxDate}
                {...other}
              />
            </Stack>

            {error && (
              <Typography variant="caption" sx={{ mt: 0.5, ml: 0.5, color: 'error.main' }}>
                {error.message}
              </Typography>
            )}
            {!error && holidayWarning && (
              <Typography variant="caption" sx={{ mt: 0.5, ml: 0.5, color: 'error.main' }}>
                {holidayWarning}
              </Typography>
            )}
          </Stack>
        );
      }}
    />
  );
}
