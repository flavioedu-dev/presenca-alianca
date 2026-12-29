import type { AuthenticatedUser } from '@/shared/types/common';

export type AttendanceStatus = 'present' | 'absent';

export const ABSENCE_REASONS = [
  { code: 'doenca_consulta', label: 'Doença ou consulta médica' },
  { code: 'falta_transporte', label: 'Falta de transporte' },
  { code: 'compromisso_familiar', label: 'Compromisso familiar' },
  { code: 'responsavel_indisponivel', label: 'Responsável indisponível para levar ou buscar' },
  { code: 'conflito_escola_atividade', label: 'Conflito com escola ou outra atividade' },
  { code: 'problema_horario', label: 'Problema de horário' },
  { code: 'viagem_mudanca', label: 'Viagem ou mudança temporária' },
  { code: 'sem_justificativa', label: 'Sem justificativa informada' },
  { code: 'outro', label: 'Outro' },
] as const;

export type AbsenceReasonCode = (typeof ABSENCE_REASONS)[number]['code'];

const REASON_LABEL_MAP = new Map<string, string>(
  ABSENCE_REASONS.map((reason) => [reason.code, reason.label]),
);

export function getAbsenceReasonLabel(code: string | null | undefined): string {
  if (!code) return 'Não informado';
  return REASON_LABEL_MAP.get(code) ?? code;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  lessonDate: string;
  status: AttendanceStatus;
  absenceReasonCode: string | null;
  absenceNote: string | null;
  recordedBy: string;
  recordedByName: string;
  updatedBy: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceAuditEntry {
  id: string;
  attendanceRecordId: string;
  classId: string;
  studentId: string;
  lessonDate: string;
  action: 'created' | 'updated';
  previousStatus: AttendanceStatus | null;
  newStatus: AttendanceStatus;
  previousReasonCode: string | null;
  newReasonCode: string | null;
  previousNote: string | null;
  newNote: string | null;
  changedBy: string | null;
  changedByName: string;
  changedAt: string;
}

export interface AttendanceDraftEntry {
  studentId: string;
  status: AttendanceStatus;
  absenceReasonCode: string | null;
  absenceNote: string | null;
}

export function validateAttendanceEntry(entry: AttendanceDraftEntry): string | null {
  if (entry.status === 'absent' && !entry.absenceReasonCode) {
    return 'Selecione um motivo padronizado para a falta.';
  }
  return null;
}

export function normalizeAttendanceEntry(entry: AttendanceDraftEntry): AttendanceDraftEntry {
  if (entry.status === 'present') {
    return {
      studentId: entry.studentId,
      status: 'present',
      absenceReasonCode: null,
      absenceNote: null,
    };
  }

  const trimmedNote = entry.absenceNote?.trim() ?? '';
  return {
    studentId: entry.studentId,
    status: 'absent',
    absenceReasonCode: entry.absenceReasonCode,
    // Texto livre é sempre opcional, inclusive quando o motivo é "Outro".
    absenceNote: trimmedNote.length > 0 ? trimmedNote : null,
  };
}

export interface AttendanceQuery {
  classId?: string;
  months?: string[];
}

export interface AttendanceRepository {
  listByClassAndDate(
    classId: string,
    lessonDate: string,
    user: AuthenticatedUser,
  ): Promise<AttendanceRecord[]>;
  listRecordedDatesForClass(classId: string, user: AuthenticatedUser): Promise<string[]>;
  listForReports(query: AttendanceQuery, user: AuthenticatedUser): Promise<AttendanceRecord[]>;
  saveLessonBatch(
    classId: string,
    lessonDate: string,
    entries: AttendanceDraftEntry[],
    user: AuthenticatedUser,
  ): Promise<AttendanceRecord[]>;
  listAuditHistory(recordId: string, user: AuthenticatedUser): Promise<AttendanceAuditEntry[]>;
}
