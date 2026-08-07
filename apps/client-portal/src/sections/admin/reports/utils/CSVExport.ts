import { fDate } from 'src/utils/format-time';
import { downloadByFile } from 'src/utils/download/index';

export const downloadBlob = (blob: Blob, filename: string) => {
  downloadByFile(blob, filename);
};

export const generateDateRangeFilename = (
  prefix: string,
  startDate: Date,
  endDate: Date,
  extension: string = 'csv'
) => `${prefix}-${fDate(startDate)}-to-${fDate(endDate)}.${extension}`;
