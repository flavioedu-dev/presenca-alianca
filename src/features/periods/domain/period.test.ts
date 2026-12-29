import { describe, expect, it } from 'vitest';
import { validatePeriodInput } from './period';

describe('period domain validation', () => {
  it('valida intervalo de datas corretamente', () => {
    expect(
      validatePeriodInput({
        name: '1º Trimestre 2027',
        startDate: '2027-01-01',
        endDate: '2027-03-31',
        notes: '',
        isActive: true,
      }),
    ).toEqual({});

    const errors = validatePeriodInput({
      name: '1º Trimestre 2027',
      startDate: '2027-04-01',
      endDate: '2027-03-31',
      notes: '',
      isActive: true,
    });
    expect(errors.endDate).toBeTruthy();
  });
});
