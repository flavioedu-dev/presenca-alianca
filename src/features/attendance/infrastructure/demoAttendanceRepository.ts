import {
  createDemoId,
  readDemoDb,
  updateDemoDb,
  type DemoAttendanceAuditRow,
  type DemoAttendanceRow,
  type DemoDatabase,
} from '@/shared/lib/demoDb';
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
} from '../domain/attendance';

function getAllowedClassIds(db: DemoDatabase, user: AuthenticatedUser): Set<string> {
  if (user.role === 'admin') {
    return new Set(db.classes.map((c) => c.id));
  }
  return new Set(db.classes.filter((c) => c.teacher_id === user.teacherId).map((c) => c.id));
}

function getProfileNameMap(db: DemoDatabase): Map<string, string> {
  return new Map(db.profiles.map((p) => [p.id, p.full_name]));
}

function mapRecord(row: DemoAttendanceRow, profileNames: Map<string, string>): AttendanceRecord {
  return {
    id: row.id,
    classId: row.class_id,
    studentId: row.student_id,
    lessonDate: row.lesson_date,
    status: row.status,
    absenceReasonCode: row.absence_reason_code,
    absenceNote: row.absence_note,
    recordedBy: row.recorded_by,
    recordedByName: profileNames.get(row.recorded_by) ?? 'Usuário do sistema',
    updatedBy: row.updated_by,
    updatedByName: profileNames.get(row.updated_by) ?? 'Usuário do sistema',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAudit(row: DemoAttendanceAuditRow): AttendanceAuditEntry {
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

export const demoAttendanceRepository: AttendanceRepository = {
  async listByClassAndDate(classId: string, lessonDate: string, user: AuthenticatedUser) {
    const db = readDemoDb();
    const allowed = getAllowedClassIds(db, user);
    if (!allowed.has(classId)) return [];

    const profileNames = getProfileNameMap(db);
    return db.attendance_records
      .filter((r) => r.class_id === classId && r.lesson_date === lessonDate)
      .map((r) => mapRecord(r, profileNames));
  },

  async listRecordedDatesForClass(classId: string, user: AuthenticatedUser) {
    const db = readDemoDb();
    const allowed = getAllowedClassIds(db, user);
    if (!allowed.has(classId)) return [];

    const uniqueDates = new Set(
      db.attendance_records.filter((r) => r.class_id === classId).map((r) => r.lesson_date),
    );
    return [...uniqueDates].sort((a, b) => b.localeCompare(a));
  },

  async listForReports(query: AttendanceQuery, user: AuthenticatedUser) {
    const db = readDemoDb();
    const allowed = getAllowedClassIds(db, user);
    const monthsSet = query.months && query.months.length > 0 ? new Set(query.months) : null;
    const profileNames = getProfileNameMap(db);

    return db.attendance_records
      .filter((record) => {
        if (!allowed.has(record.class_id)) return false;
        if (query.classId && record.class_id !== query.classId) return false;
        if (monthsSet && !monthsSet.has(getMonthKey(record.lesson_date))) return false;
        return true;
      })
      .map((r) => mapRecord(r, profileNames));
  },

  async saveLessonBatch(
    classId: string,
    lessonDate: string,
    entries: AttendanceDraftEntry[],
    user: AuthenticatedUser,
  ) {
    return updateDemoDb((db) => {
      const allowed = getAllowedClassIds(db, user);
      if (!allowed.has(classId)) {
        throw new Error('Você não tem permissão para registrar frequência nesta turma.');
      }

      const now = new Date().toISOString();
      const profileNames = getProfileNameMap(db);
      const actorName = profileNames.get(user.id) ?? user.fullName;
      const saved: AttendanceRecord[] = [];

      for (const rawEntry of entries) {
        const errorMessage = validateAttendanceEntry(rawEntry);
        if (errorMessage) {
          throw new Error(errorMessage);
        }
        const entry = normalizeAttendanceEntry(rawEntry);

        const existing = db.attendance_records.find(
          (r) =>
            r.class_id === classId &&
            r.student_id === entry.studentId &&
            r.lesson_date === lessonDate,
        );

        if (!existing) {
          const record: DemoAttendanceRow = {
            id: createDemoId('att'),
            class_id: classId,
            student_id: entry.studentId,
            lesson_date: lessonDate,
            status: entry.status,
            absence_reason_code: entry.absenceReasonCode,
            absence_note: entry.absenceNote,
            recorded_by: user.id,
            updated_by: user.id,
            created_at: now,
            updated_at: now,
          };
          db.attendance_records.push(record);
          db.attendance_audit_logs.push({
            id: createDemoId('audit'),
            attendance_record_id: record.id,
            class_id: classId,
            student_id: entry.studentId,
            lesson_date: lessonDate,
            action: 'created',
            previous_status: null,
            new_status: entry.status,
            previous_reason_code: null,
            new_reason_code: entry.absenceReasonCode,
            previous_note: null,
            new_note: entry.absenceNote,
            changed_by: user.id,
            changed_by_name: actorName,
            changed_at: now,
          });
          saved.push(mapRecord(record, profileNames));
        } else {
          const changed =
            existing.status !== entry.status ||
            existing.absence_reason_code !== entry.absenceReasonCode ||
            existing.absence_note !== entry.absenceNote;

          if (changed) {
            db.attendance_audit_logs.push({
              id: createDemoId('audit'),
              attendance_record_id: existing.id,
              class_id: classId,
              student_id: entry.studentId,
              lesson_date: lessonDate,
              action: 'updated',
              previous_status: existing.status,
              new_status: entry.status,
              previous_reason_code: existing.absence_reason_code,
              new_reason_code: entry.absenceReasonCode,
              previous_note: existing.absence_note,
              new_note: entry.absenceNote,
              changed_by: user.id,
              changed_by_name: actorName,
              changed_at: now,
            });
            existing.status = entry.status;
            existing.absence_reason_code = entry.absenceReasonCode;
            existing.absence_note = entry.absenceNote;
            existing.updated_by = user.id;
            existing.updated_at = now;
          }
          saved.push(mapRecord(existing, profileNames));
        }
      }

      return saved;
    });
  },

  async listAuditHistory(recordId: string, user: AuthenticatedUser) {
    const db = readDemoDb();
    const allowed = getAllowedClassIds(db, user);

    return db.attendance_audit_logs
      .filter((entry) => entry.attendance_record_id === recordId && allowed.has(entry.class_id))
      .sort((a, b) => b.changed_at.localeCompare(a.changed_at))
      .map(mapAudit);
  },
};
