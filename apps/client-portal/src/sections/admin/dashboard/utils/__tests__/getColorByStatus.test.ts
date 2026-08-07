import { it, expect, describe } from 'vitest';

import { getColorByStatus } from '../getColorByStatus';

describe('getColorByStatus', () => {
  it('returns success for completed status', () => {
    expect(getColorByStatus('completed')).toBe('success');
  });

  it('returns warning for partially_completed status', () => {
    expect(getColorByStatus('partially_completed')).toBe('warning');
  });

  it('returns error for not_started status', () => {
    expect(getColorByStatus('not_started')).toBe('error');
  });

  it('returns error for unknown status', () => {
    expect(getColorByStatus('unknown_status')).toBe('error');
  });

  it('returns error for empty string', () => {
    expect(getColorByStatus('')).toBe('error');
  });
});
