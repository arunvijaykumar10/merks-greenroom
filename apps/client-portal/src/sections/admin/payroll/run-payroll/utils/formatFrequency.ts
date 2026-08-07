export const formatFrequency = (frequency: string): string => {
  const frequencyMap: Record<string, string> = {
    weekly: 'Weekly',
    biweekly: 'Bi-Weekly',
    monthly: 'Monthly',
  };

  return frequencyMap[frequency.toLowerCase()] || frequency;
};
