import { it, expect, describe } from 'vitest';

import * as utils from '../index';

describe('dashboard utils index', () => {
  it('exports getColorByStatus function', () => {
    expect(utils.getColorByStatus).toBeDefined();
    expect(typeof utils.getColorByStatus).toBe('function');
  });
});
