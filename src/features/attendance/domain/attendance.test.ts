import { describe, expect, it } from 'vitest';
import {
  ABSENCE_REASONS,
  getAbsenceReasonLabel,
  normalizeAttendanceEntry,
  validateAttendanceEntry,
} from './attendance';

describe('attendance domain rules', () => {
  it('contém exatamente os 9 motivos padronizados de falta', () => {
    expect(ABSENCE_REASONS).toHaveLength(9);
    expect(getAbsenceReasonLabel('outro')).toBe('Outro');
    expect(getAbsenceReasonLabel('doenca_consulta')).toBe('Doença ou consulta médica');
  });

  it('exige motivo padronizado quando o status é falta', () => {
    expect(
      validateAttendanceEntry({
        studentId: 's1',
        status: 'absent',
        absenceReasonCode: null,
        absenceNote: null,
      }),
    ).toBeTruthy();

    expect(
      validateAttendanceEntry({
        studentId: 's1',
        status: 'absent',
        absenceReasonCode: 'falta_transporte',
        absenceNote: null,
      }),
    ).toBeNull();
  });

  it('permite texto livre vazio inclusive quando o motivo é "outro"', () => {
    expect(
      validateAttendanceEntry({
        studentId: 's1',
        status: 'absent',
        absenceReasonCode: 'outro',
        absenceNote: '   ',
      }),
    ).toBeNull();

    const normalized = normalizeAttendanceEntry({
      studentId: 's1',
      status: 'absent',
      absenceReasonCode: 'outro',
      absenceNote: '   ',
    });

    expect(normalized.absenceReasonCode).toBe('outro');
    expect(normalized.absenceNote).toBeNull();
  });

  it('limpa motivo e observação quando o status é presente', () => {
    const normalized = normalizeAttendanceEntry({
      studentId: 's1',
      status: 'present',
      absenceReasonCode: 'doenca_consulta',
      absenceNote: 'Anotação antiga',
    });

    expect(normalized.absenceReasonCode).toBeNull();
    expect(normalized.absenceNote).toBeNull();
  });
});
