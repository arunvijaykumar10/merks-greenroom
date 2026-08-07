import userCreationSchema from '../userCreationSchema';

describe('userCreationSchema', () => {
  it('validates valid user data', () => {
    const validData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
      phone: '+1234567890',
      is_active: true,
    };

    const result = userCreationSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('requires first_name', () => {
    const invalidData = {
      last_name: 'Doe',
      email: 'john@test.com',
    };

    const result = userCreationSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('first_name'))).toBe(true);
    }
  });

  it('requires last_name', () => {
    const invalidData = {
      first_name: 'John',
      email: 'john@test.com',
    };

    const result = userCreationSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('last_name'))).toBe(true);
    }
  });

  it('requires valid email', () => {
    const invalidData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'invalid-email',
    };

    const result = userCreationSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('email'))).toBe(true);
    }
  });

  it('allows optional phone field', () => {
    const validData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
    };

    const result = userCreationSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('validates phone number format when provided', () => {
    const invalidData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
      phone: 'invalid-phone',
    };

    const result = userCreationSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('phone'))).toBe(true);
    }
  });

  it('defaults is_active to true', () => {
    const data = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
    };

    const result = userCreationSchema.parse(data);
    expect(result.is_active).toBe(true);
  });

  it('transforms string boolean to boolean for is_active', () => {
    const data = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
      is_active: 'true',
    };

    const result = userCreationSchema.parse(data);
    expect(result.is_active).toBe(true);
  });

  it('accepts boolean for is_active', () => {
    const data = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@test.com',
      is_active: false,
    };

    const result = userCreationSchema.parse(data);
    expect(result.is_active).toBe(false);
  });
});
