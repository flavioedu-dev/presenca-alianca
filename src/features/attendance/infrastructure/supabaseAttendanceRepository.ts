import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import { getMonthKey } from '@/shared/lib/date';
import type { AuthenticatedUser } from '@/shared/types/common';
import {
  normalizeAttendanceEntry,
  validateAttendanceEntry,
  type AttendanceAuditEntry,
  type AttendanceDraftEntry,
  type AttendanceQuery,
  type AttendanceRecord,
  type AttendanceRepository,
  type AttendanceStatus,
} from '../domain/attendance';

interface ProfileJoin {
  full_name: string;
}

interface AttendanceRow {
  id: string;
  class_id: string;
  student_id: string;
  lesson_date: string;
  status: AttendanceStatus;
  absence_reason_code: string | null;
  absence_note: string | null;
  recorded_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  recorded_profile?: ProfileJoin | ProfileJoin[] | null;
  updated_profile?: ProfileJoin | ProfileJoin[] | null;
}

interface AuditRow {
  id: string;
  attendance_record_id: string;
  class_id: string;
  student_id: string;
  lesson_date: string;
  action: 'created' | 'updated';
  previous_status: AttendanceStatus | null;
  new_status: AttendanceStatus;
  previous_reason_code: string | null;
  new_reason_code: string | null;
  previous_note: string | null;
  new_note: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_at: string;
}

function extractName(join: ProfileJoin | ProfileJoin[] | null | undefined): string {
  if (!join) return 'Usuário do sistema';
  if (Array.isArray(join)) return join[0]?.full_name ?? 'Usuário do sistema';
  return join.full_name;
}

function mapRecord(row: AttendanceRow): AttendanceRecord {
  return {
    id: row.id,
    classId: row.class_id,
    studentId: row.student_id,
    lessonDate: row.lesson_date,
    status: row.status,
    absenceReasonCode: row.absence_reason_code,
    absenceNote: row.absence_note,
    recordedBy: row.recorded_by,
    recordedByName: extractName(row.recorded_profile),
    updatedBy: row.updated_by,
    updatedByName: extractName(row.updated_profile),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAudit(row: AuditRow): AttendanceAuditEntry {
  return {
    id: row.id,
    attendanceRecordId: row.attendance_record_id,
    classId: row.class_id,
    studentId: row.student_id,
    lessonDate: row.lesson_date,
    action: row.action,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    previousReasonCode: row.previous_reason_code,
    newReasonCode: row.new_reason_code,
    previousNote: row.previous_note,
    newNote: row.new_note,
    changedBy: row.changed_by,
    changedByName: row.changed_by_name ?? 'Usuário do sistema',
    changedAt: row.changed_at,
  };
}

const ATTENDANCE_SELECT = `
  id,
  class_id,
  student_id,
  lesson_date,
  status,
  absence_reason_code,
  absence_note,
  recorded_by,
  updated_by,
  created_at,
  updated_at,
  recorded_profile:profiles!attendance_records_recorded_by_fkey(full_name),
  updated_profile:profiles!attendance_records_updated_by_fkey(full_name)
`;

export const supabaseAttendanceRepository: AttendanceRepository = {
  async listByClassAndDate(classId: string, lessonDate: string) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('attendance_records')
      .select(ATTENDANCE_SELECT)
      .eq('class_id', classId)
      .eq('lesson_date', lessonDate);

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar frequência.'));
    return (data as unknown as AttendanceRow[]).map(mapRecord);
  },

  async listRecordedDatesForClass(classId: string) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('attendance_records')
      .select('lesson_date')
      .eq('class_id', classId)
      .order('lesson_date', { ascending: false });

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar datas registradas.'));
    const unique = new Set((data as Array<{ lesson_date: string }>).map((d) => d.lesson_date));
    return [...unique].sort((a, b) => b.localeCompare(a));
  },

  async listForReports(query: AttendanceQuery) {
    const supabase = getSupabaseClient();
    let req = supabase.from('attendance_records').select(ATTENDANCE_SELECT);

    if (query.classId) {
      req = req.eq('class_id', query.classId);
    }

    const { data, error } = await req;
    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar dados de relatório.'));

    const records = (data as unknown as AttendanceRow[]).map(mapRecord);
    if (!query.months || query.months.length === 0) {
      return records;
    }

    const monthSet = new Set(query.months);
    return records.filter((record) => monthSet.has(getMonthKey(record.lessonDate)));
  },

  async saveLessonBatch(
    classId: string,
    lessonDate: string,
    entries: AttendanceDraftEntry[],
    user: AuthenticatedUser,
  ) {
    const payload = entries.map((raw) => {
      const validationError = validateAttendanceEntry(raw);
      if (validationError) {
        throw new Error(validationError);
      }
      const normalized = normalizeAttendanceEntry(raw);
      return {
        class_id: classId,
        student_id: normalized.studentId,
        lesson_date: lessonDate,
        status: normalized.status,
        absence_reason_code: normalized.absenceReasonCode,
        absence_note: normalized.absenceNote,
        recorded_by: user.id,
        updated_by: user.id,
      };
    });

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('attendance_records')
      .upsert(payload, { onConflict: 'class_id,student_id,lesson_date' })
      .select(ATTENDANCE_SELECT);

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao salvar frequência.'));
    return (data as unknown as AttendanceRow[]).map(mapRecord);
  },

  async listAuditHistory(recordId: string) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('attendance_audit_logs')
      .select(
        'id, attendance_record_id, class_id, student_id, lesson_date, action, previous_status, new_status, previous_reason_code, new_reason_code, previous_note, new_note, changed_by, changed_by_name, changed_at',
      )
      .eq('attendance_record_id', recordId)
      .order('changed_at', { ascending: false });

    if (error) {
      throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar histórico de alterações.'));
    }
    return (data as AuditRow[]).map(mapAudit);
  },
};
