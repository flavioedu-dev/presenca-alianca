import { describe, expect, it } from 'vitest';
import type { AttendanceRecord } from '@/features/attendance/domain/attendance';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import type { Student } from '@/features/students/domain/student';
import { buildAttendanceReport, extractAvailableMonths } from './report';

const sampleClasses: ClassGroup[] = [
  {
    id: 'c1',
    name: 'Turma A',
    periodId: 'p1',
    teacherId: 't1',
    weekday: 2,
    startTime: '14:00',
    durationMinutes: 60,
    active: true,
    createdAt: '',
    updatedAt: '',
  },
];

const sampleStudents: Student[] = [
  { id: 's1', name: 'Lucas', age: 12, classId: 'c1', active: true, createdAt: '', updatedAt: '' },
  { id: 's2', name: 'Sofia', age: 13, classId: 'c1', active: true, createdAt: '', updatedAt: '' },
];

const sampleRecords: AttendanceRecord[] = [
  {
    id: 'r1',
    classId: 'c1',
    studentId: 's1',
    lessonDate: '2026-10-06',
    status: 'present',
    absenceReasonCode: null,
    absenceNote: null,
    recordedBy: 'u1',
    recordedByName: 'Prof',
    updatedBy: 'u1',
    updatedByName: 'Prof',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'r2',
    classId: 'c1',
    studentId: 's2',
    lessonDate: '2026-10-06',
    status: 'absent',
    absenceReasonCode: 'doenca_consulta',
    absenceNote: null,
    recordedBy: 'u1',
    recordedByName: 'Prof',
    updatedBy: 'u1',
    updatedByName: 'Prof',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'r3',
    classId: 'c1',
    studentId: 's1',
    lessonDate: '2026-11-03',
    status: 'absent',
    absenceReasonCode: 'doenca_consulta',
    absenceNote: null,
    recordedBy: 'u1',
    recordedByName: 'Prof',
    updatedBy: 'u1',
    updatedByName: 'Prof',
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'r4',
    classId: 'c1',
    studentId: 's2',
    lessonDate: '2026-11-03',
    status: 'absent',
    absenceReasonCode: 'falta_transporte',
    absenceNote: null,
    recordedBy: 'u1',
    recordedByName: 'Prof',
    updatedBy: 'u1',
    updatedByName: 'Prof',
    createdAt: '',
    updatedAt: '',
  },
];

describe('report aggregation', () => {
  it('extrai meses disponíveis ordenados', () => {
    expect(extractAvailableMonths(sampleRecords)).toEqual(['2026-10', '2026-11']);
  });

  it('calcula presenças, faltas, taxa e motivos ordenados por frequência', () => {
    const report = buildAttendanceReport(sampleRecords, sampleClasses, sampleStudents);

    expect(report.totalRecords).toBe(4);
    expect(report.presentCount).toBe(1);
    expect(report.absentCount).toBe(3);
    expect(report.attendanceRate).toBe(25);
    expect(report.lessonsCount).toBe(2);

    expect(report.reasons[0]).toMatchObject({
      code: 'doenca_consulta',
      count: 2,
      percentage: 66.7,
    });
    expect(report.reasons[1]).toMatchObject({
      code: 'falta_transporte',
      count: 1,
      percentage: 33.3,
    });

    expect(report.byStudent[0].studentName).toBe('Sofia');
    expect(report.byStudent[0].absentCount).toBe(2);
  });
});
