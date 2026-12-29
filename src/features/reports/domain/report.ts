import {
  getAbsenceReasonLabel,
  type AttendanceRecord,
} from '@/features/attendance/domain/attendance';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import type { Student } from '@/features/students/domain/student';
import { getMonthKey } from '@/shared/lib/date';

export interface ReasonSummaryItem {
  code: string;
  label: string;
  count: number;
  percentage: number;
}

export interface ClassSummaryItem {
  classId: string;
  className: string;
  totalRecords: number;
  lessonsCount: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  topReasonLabel: string;
}

export interface StudentSummaryItem {
  studentId: string;
  studentName: string;
  className: string;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  topReasonLabel: string;
}

export interface AttendanceReportSummary {
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  lessonsCount: number;
  reasons: ReasonSummaryItem[];
  byClass: ClassSummaryItem[];
  byStudent: StudentSummaryItem[];
}

function roundPercentage(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function findTopReasonLabel(reasonCounts: Map<string, number>): string {
  let topCode: string | null = null;
  let topCount = 0;

  for (const [code, count] of reasonCounts.entries()) {
    if (count > topCount) {
      topCode = code;
      topCount = count;
    }
  }

  return topCode ? getAbsenceReasonLabel(topCode) : '-';
}

export function extractAvailableMonths(records: AttendanceRecord[]): string[] {
  const unique = new Set<string>();
  for (const record of records) {
    unique.add(getMonthKey(record.lessonDate));
  }
  return [...unique].sort((a, b) => a.localeCompare(b));
}

export function buildAttendanceReport(
  records: AttendanceRecord[],
  classes: ClassGroup[],
  students: Student[],
): AttendanceReportSummary {
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const studentMap = new Map(students.map((s) => [s.id, s]));

  let presentCount = 0;
  let absentCount = 0;
  const lessonsSet = new Set<string>();
  const globalReasons = new Map<string, number>();

  const classBuckets = new Map<
    string,
    { present: number; absent: number; lessons: Set<string>; reasons: Map<string, number> }
  >();
  const studentBuckets = new Map<
    string,
    { present: number; absent: number; reasons: Map<string, number>; fallbackClassId: string }
  >();

  for (const record of records) {
    lessonsSet.add(`${record.classId}|${record.lessonDate}`);

    let classBucket = classBuckets.get(record.classId);
    if (!classBucket) {
      classBucket = { present: 0, absent: 0, lessons: new Set(), reasons: new Map() };
      classBuckets.set(record.classId, classBucket);
    }
    classBucket.lessons.add(record.lessonDate);

    let studentBucket = studentBuckets.get(record.studentId);
    if (!studentBucket) {
      studentBucket = { present: 0, absent: 0, reasons: new Map(), fallbackClassId: record.classId };
      studentBuckets.set(record.studentId, studentBucket);
    }

    if (record.status === 'present') {
      presentCount += 1;
      classBucket.present += 1;
      studentBucket.present += 1;
    } else {
      absentCount += 1;
      classBucket.absent += 1;
      studentBucket.absent += 1;
      const reasonCode = record.absenceReasonCode ?? 'sem_justificativa';
      globalReasons.set(reasonCode, (globalReasons.get(reasonCode) ?? 0) + 1);
      classBucket.reasons.set(reasonCode, (classBucket.reasons.get(reasonCode) ?? 0) + 1);
      studentBucket.reasons.set(reasonCode, (studentBucket.reasons.get(reasonCode) ?? 0) + 1);
    }
  }

  const totalRecords = presentCount + absentCount;

  const reasons: ReasonSummaryItem[] = [...globalReasons.entries()]
    .map(([code, count]) => ({
      code,
      label: getAbsenceReasonLabel(code),
      count,
      percentage: roundPercentage(count, absentCount),
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));

  const byClass: ClassSummaryItem[] = [...classBuckets.entries()]
    .map(([classId, bucket]) => {
      const total = bucket.present + bucket.absent;
      return {
        classId,
        className: classMap.get(classId) ?? 'Turma removida',
        totalRecords: total,
        lessonsCount: bucket.lessons.size,
        presentCount: bucket.present,
        absentCount: bucket.absent,
        attendanceRate: roundPercentage(bucket.present, total),
        topReasonLabel: findTopReasonLabel(bucket.reasons),
      };
    })
    .sort((a, b) => a.className.localeCompare(b.className, 'pt-BR'));

  const byStudent: StudentSummaryItem[] = [...studentBuckets.entries()]
    .map(([studentId, bucket]) => {
      const student = studentMap.get(studentId);
      const total = bucket.present + bucket.absent;
      const classId = student?.classId ?? bucket.fallbackClassId;
      return {
        studentId,
        studentName: student?.name ?? 'Aluno removido',
        className: classMap.get(classId) ?? 'Turma removida',
        presentCount: bucket.present,
        absentCount: bucket.absent,
        attendanceRate: roundPercentage(bucket.present, total),
        topReasonLabel: findTopReasonLabel(bucket.reasons),
      };
    })
    .sort((a, b) => b.absentCount - a.absentCount || a.studentName.localeCompare(b.studentName, 'pt-BR'));

  return {
    totalRecords,
    presentCount,
    absentCount,
    attendanceRate: roundPercentage(presentCount, totalRecords),
    lessonsCount: lessonsSet.size,
    reasons,
    byClass,
    byStudent,
  };
}
