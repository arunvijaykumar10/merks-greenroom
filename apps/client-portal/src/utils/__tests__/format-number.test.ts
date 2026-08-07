import { it, vi, expect, describe } from 'vitest';

import { fData, fNumber, fPercent, fCurrency, fShortenNumber } from '../format-number';

// Mock the locale function
vi.mock('src/locales', () => ({
  formatNumberLocale: () => ({ code: 'en-US', currency: 'USD' }),
}));

describe('format-number utils', () => {
  describe('fNumber', () => {
    it('formats numbers correctly', () => {
      expect(fNumber(1234.56)).toBe('1,234.56');
      expect(fNumber(1000)).toBe('1,000');
    });

    it('handles null/undefined values', () => {
      expect(fNumber(null)).toBe('');
      expect(fNumber(undefined)).toBe('');
    });
  });

  describe('fCurrency', () => {
    it('formats currency correctly', () => {
      expect(fCurrency(1234.56)).toBe('$1,234.56');
      expect(fCurrency(1000)).toBe('$1,000');
    });

    it('handles null values', () => {
      expect(fCurrency(null)).toBe('');
    });
  });

  describe('fPercent', () => {
    it('formats percentages correctly', () => {
      expect(fPercent(50)).toBe('50%');
      expect(fPercent(25.5)).toBe('25.5%');
    });
  });

  describe('fShortenNumber', () => {
    it('shortens large numbers', () => {
      expect(fShortenNumber(1000)).toBe('1k');
      expect(fShortenNumber(1000000)).toBe('1m');
    });
  });

  describe('fData', () => {
    it('formats data sizes correctly', () => {
      expect(fData(0)).toBe('0 bytes');
      expect(fData(1024)).toBe('1 Kb');
      expect(fData(1048576)).toBe('1 Mb');
    });
  });
});
