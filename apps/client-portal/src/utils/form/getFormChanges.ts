import type { FormValues } from 'src/types/common';

import _ from 'lodash';

const normalize = (data: FormValues): string | string[] | FormValues => {
  if (_.isArray(data)) {
    return data.map(normalize);
  }
  if (_.isPlainObject(data)) {
    if ('value' in data) {
      return normalize(data.value);
    }
    return _.mapValues(data, normalize);
  }
  if (_.isObject(data)) {
    return data;
  }
  return data == null ? '' : String(data as string | number | boolean);
};

const handleArrayChanges = (
  currentValues: object[],
  newValues: object[],
  changedValues: FormValues,
  key: string
): void => {
  const changedObjects: object[] = [];
  const maxLength = Math.max(newValues.length, currentValues.length);

  for (let i = 0; i < maxLength; i++) {
    const newObj = newValues[i];
    const currentObj = currentValues[i];

    if (!_.isEqual(normalize(newObj), normalize(currentObj)) && newObj) {
      changedObjects.push(newObj);
    }
  }

  if (changedObjects.length > 0) {
    changedValues[key] = changedObjects;
  }
};

const handleNormalChanges = (
  currentValues: FormValues,
  newValues: FormValues,
  changedValues: FormValues,
  key: string
): void => {
  const newVal = normalize(newValues[key]);
  const currentVal = normalize(currentValues[key]);

  if (!_.isEqual(newVal, currentVal)) {
    changedValues[key] = newValues[key];
  }
};

export const getFormChanges = <T extends FormValues>({
  defaultValues,
  formValues,
  alwaysIncludedKeys = [],
}: {
  defaultValues: T;
  formValues: T;
  alwaysIncludedKeys?: string[];
}): Partial<T> => {
  const changedValues: Partial<T> = {};

  for (const key in formValues) {
    if (alwaysIncludedKeys.includes(key)) {
      changedValues[key] = formValues[key];
      continue;
    }

    const currentVal = defaultValues[key];
    const newVal = formValues[key];

    if (_.isArray(newVal) && _.isArray(currentVal)) {
      handleArrayChanges(currentVal, newVal, changedValues, key);
    } else {
      handleNormalChanges(defaultValues, formValues, changedValues, key);
    }
  }

  return changedValues;
};
