import type { WorkLocation } from 'src/pages/admin/payees/types';

export const getWorkLocationDefaultValues = ({ id }: Partial<WorkLocation> = {}) => id || null;
