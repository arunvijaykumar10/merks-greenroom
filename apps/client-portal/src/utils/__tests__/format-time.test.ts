import { it, expect, describe } from 'vitest';

import {
  fDate,
  fTime,
  fIsSame,
  fIsAfter,
  fDateTime,
  fTimestamp,
  fIsBetween,
  fDateRangeShortLabel,
} from '../format-time';

describe('format-time utils', () => {
  const testDate = new Date('2024-04-17T12:00:00Z');
  const testDate2 = new Date('2024-04-18T12:00:00Z');

  describe('fDateTime', () => {
    it('formats date and time correctly', () => {
      const result = fDateTime(testDate);
      expect(result).toContain('17 Apr 2024');
    });

    it('handles invalid dates', () => {
      expect(fDateTime(null)).toBe('Invalid date');
      expect(fDateTime('invalid')).toBe('Invalid date');
    });
  });

  describe('fDate', () => {
    it('formats date correctly', () => {
      const result = fDate(testDate);
      expect(result).toBe('17 Apr 2024');
    });

    it('handles invalid dates', () => {
      expect(fDate(null)).toBe('Invalid date');
    });
  });

  describe('fTime', () => {
    it('formats time correctly', () => {
      const result = fTime(testDate);
      expect(result).toMatch(/\d{1,2}:\d{2} [ap]m/);
    });
  });

  describe('fTimestamp', () => {
    it('returns timestamp for valid date', () => {
      const result = fTimestamp(testDate);
      expect(typeof result).toBe('number');
    });

    it('handles invalid dates', () => {
      expect(fTimestamp(null)).toBe('Invalid date');
    });
  });

  describe('fIsBetween', () => {
    it('checks if date is between two dates', () => {
      const middleDate = new Date('2024-04-17T18:00:00Z');
      expect(fIsBetween(middleDate, testDate, testDate2)).toBe(true);
    });

    it('handles invalid dates', () => {
      expect(fIsBetween(null, testDate, testDate2)).toBe(false);
    });
  });

  describe('fIsAfter', () => {
    it('checks if date is after another', () => {
      expect(fIsAfter(testDate2, testDate)).toBe(true);
      expect(fIsAfter(testDate, testDate2)).toBe(false);
    });
  });

  describe('fIsSame', () => {
    it('checks if dates are the same', () => {
      expect(fIsSame(testDate, testDate, 'day')).toBe(true);
      expect(fIsSame(testDate, testDate2, 'day')).toBe(false);
    });
  });

  describe('fDateRangeShortLabel', () => {
    it('formats date range correctly', () => {
      const result = fDateRangeShortLabel(testDate, testDate2);
      expect(result).toContain('17');
      expect(result).toContain('18 Apr 2024');
    });

    it('handles same day', () => {
      const result = fDateRangeShortLabel(testDate, testDate);
      expect(result).toBe('17 Apr 2024');
    });
  });
});
