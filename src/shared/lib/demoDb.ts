import type { UserRole, Weekday } from '@/shared/types/common';

export const DEMO_STORAGE_KEY = 'presenca-alianca:demo-db:v1';
export const DEMO_SESSION_KEY = 'presenca-alianca:demo-user-id:v1';

export interface DemoProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export interface DemoTeacherRow {
  id: string;
  profile_id: string | null;
  name: string;
  email: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemoPeriodRow {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemoClassRow {
  id: string;
  name: string;
  period_id: string;
  teacher_id: string;
  weekday: Weekday;
  start_time: string;
  duration_minutes: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemoStudentRow {
  id: string;
  name: string;
  age: number;
  class_id: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemoAttendanceRow {
  id: string;
  class_id: string;
  student_id: string;
  lesson_date: string;
  status: 'present' | 'absent';
  absence_reason_code: string | null;
  absence_note: string | null;
  recorded_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
}

export interface DemoAttendanceAuditRow {
  id: string;
  attendance_record_id: string;
  class_id: string;
  student_id: string;
  lesson_date: string;
  action: 'created' | 'updated';
  previous_status: 'present' | 'absent' | null;
  new_status: 'present' | 'absent';
  previous_reason_code: string | null;
  new_reason_code: string | null;
  previous_note: string | null;
  new_note: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_at: string;
}

export interface DemoDatabase {
  profiles: DemoProfileRow[];
  teachers: DemoTeacherRow[];
  periods: DemoPeriodRow[];
  classes: DemoClassRow[];
  students: DemoStudentRow[];
  attendance_records: DemoAttendanceRow[];
  attendance_audit_logs: DemoAttendanceAuditRow[];
}

export function createDemoId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createSeedDatabase(): DemoDatabase {
  const createdAt = '2026-10-01T09:00:00.000Z';

  const profiles: DemoProfileRow[] = [
    {
      id: 'profile-admin',
      full_name: 'Ana Paula Ferreira (Admin)',
      email: 'admin@casaalianca.demo',
      role: 'admin',
      active: true,
    },
    {
      id: 'profile-carlos',
      full_name: 'Carlos Eduardo Lima',
      email: 'carlos@casaalianca.demo',
      role: 'teacher',
      active: true,
    },
    {
      id: 'profile-mariana',
      full_name: 'Mariana Souza',
      email: 'mariana@casaalianca.demo',
      role: 'teacher',
      active: true,
    },
    {
      id: 'profile-rafael',
      full_name: 'Rafael Oliveira',
      email: 'rafael@casaalianca.demo',
      role: 'teacher',
      active: true,
    },
  ];

  const teachers: DemoTeacherRow[] = [
    {
      id: 'teacher-carlos',
      profile_id: 'profile-carlos',
      name: 'Carlos Eduardo Lima',
      email: 'carlos@casaalianca.demo',
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'teacher-mariana',
      profile_id: 'profile-mariana',
      name: 'Mariana Souza',
      email: 'mariana@casaalianca.demo',
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'teacher-rafael',
      profile_id: 'profile-rafael',
      name: 'Rafael Oliveira',
      email: 'rafael@casaalianca.demo',
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
  ];

  const periods: DemoPeriodRow[] = [
    {
      id: 'period-2026-q4',
      name: '4º Trimestre 2026',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      notes: 'Período regular de três meses da oficina de informática.',
      is_active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
  ];

  const classes: DemoClassRow[] = [
    {
      id: 'class-tue',
      name: 'Informática — Turma A (Terça)',
      period_id: 'period-2026-q4',
      teacher_id: 'teacher-carlos',
      weekday: 2,
      start_time: '14:00',
      duration_minutes: 60,
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'class-wed',
      name: 'Informática — Turma B (Quarta)',
      period_id: 'period-2026-q4',
      teacher_id: 'teacher-mariana',
      weekday: 3,
      start_time: '15:00',
      duration_minutes: 60,
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
    {
      id: 'class-thu',
      name: 'Informática — Turma C (Quinta)',
      period_id: 'period-2026-q4',
      teacher_id: 'teacher-rafael',
      weekday: 4,
      start_time: '10:00',
      duration_minutes: 60,
      active: true,
      created_at: createdAt,
      updated_at: createdAt,
    },
  ];

  const students: DemoStudentRow[] = [
    // Turma A — Carlos (Terça)
    { id: 'stu-1', name: 'Lucas Gabriel Mendes', age: 11, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-2', name: 'Beatriz Almeida Santos', age: 12, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-3', name: 'Pedro Henrique Rocha', age: 10, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-4', name: 'Sofia Vitória Costa', age: 13, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-5', name: 'Miguel Ferreira Alves', age: 9, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-6', name: 'Lara Cristina Ribeiro', age: 11, class_id: 'class-tue', active: true, created_at: createdAt, updated_at: createdAt },

    // Turma B — Mariana (Quarta)
    { id: 'stu-7', name: 'Gabriel Martins Silva', age: 14, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-8', name: 'Helena Oliveira Dias', age: 13, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-9', name: 'Davi Lucas Cardoso', age: 15, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-10', name: 'Manuela Barbosa Lima', age: 12, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-11', name: 'Arthur Gonçalves Souza', age: 14, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-12', name: 'Isabela Pereira Ramos', age: 13, class_id: 'class-wed', active: true, created_at: createdAt, updated_at: createdAt },

    // Turma C — Rafael (Quinta)
    { id: 'stu-13', name: 'Enzo Rafael Nogueira', age: 16, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-14', name: 'Júlia Fernandes Araújo', age: 15, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-15', name: 'Mateus Carvalho Pinto', age: 17, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-16', name: 'Valentina Correia Moraes', age: 14, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-17', name: 'Bernardo Teixeira Melo', age: 16, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
    { id: 'stu-18', name: 'Camila Duarte Vieira', age: 15, class_id: 'class-thu', active: true, created_at: createdAt, updated_at: createdAt },
  ];

  const attendance_records: DemoAttendanceRow[] = [];
  const attendance_audit_logs: DemoAttendanceAuditRow[] = [];

  const absencesMap = new Map<string, { reason: string; note: string | null }>([
    ['stu-1|2026-10-13', { reason: 'doenca_consulta', note: 'Consulta pediátrica no período da tarde.' }],
    ['stu-3|2026-10-20', { reason: 'falta_transporte', note: 'Ônibus da linha não passou no horário.' }],
    ['stu-5|2026-10-27', { reason: 'responsavel_indisponivel', note: null }],
    ['stu-2|2026-11-03', { reason: 'doenca_consulta', note: 'Resfriado.' }],
    ['stu-4|2026-11-10', { reason: 'compromisso_familiar', note: null }],
    ['stu-1|2026-11-17', { reason: 'falta_transporte', note: null }],
    ['stu-6|2026-11-24', { reason: 'conflito_escola_atividade', note: 'Prova de recuperação na escola.' }],
    ['stu-3|2026-12-08', { reason: 'viagem_mudanca', note: 'Viagem com a família.' }],
    ['stu-5|2026-12-15', { reason: 'doenca_consulta', note: null }],

    ['stu-8|2026-10-14', { reason: 'falta_transporte', note: null }],
    ['stu-10|2026-10-21', { reason: 'conflito_escola_atividade', note: 'Ensaio escolar.' }],
    ['stu-7|2026-11-04', { reason: 'sem_justificativa', note: null }],
    ['stu-9|2026-11-11', { reason: 'doenca_consulta', note: 'Dentista.' }],
    ['stu-11|2026-11-18', { reason: 'problema_horario', note: 'Saída atrasada da escola.' }],
    ['stu-8|2026-11-25', { reason: 'responsavel_indisponivel', note: 'Mãe em plantão.' }],
    ['stu-12|2026-12-09', { reason: 'outro', note: null }],
    ['stu-10|2026-12-16', { reason: 'compromisso_familiar', note: null }],

    ['stu-14|2026-10-15', { reason: 'problema_horario', note: null }],
    ['stu-15|2026-10-22', { reason: 'conflito_escola_atividade', note: 'Trabalho em grupo da escola.' }],
    ['stu-17|2026-11-05', { reason: 'falta_transporte', note: 'Chuva forte na região.' }],
    ['stu-13|2026-11-12', { reason: 'doenca_consulta', note: null }],
    ['stu-16|2026-11-19', { reason: 'sem_justificativa', note: null }],
    ['stu-15|2026-12-03', { reason: 'falta_transporte', note: null }],
    ['stu-18|2026-12-10', { reason: 'viagem_mudanca', note: null }],
    ['stu-14|2026-12-17', { reason: 'doenca_consulta', note: 'Febre.' }],
  ]);

  const classSchedules: Array<{ classId: string; actorId: string; actorName: string; dates: string[] }> = [
    {
      classId: 'class-tue',
      actorId: 'profile-carlos',
      actorName: 'Carlos Eduardo Lima',
      dates: [
        '2026-10-06',
        '2026-10-13',
        '2026-10-20',
        '2026-10-27',
        '2026-11-03',
        '2026-11-10',
        '2026-11-17',
        '2026-11-24',
        '2026-12-01',
        '2026-12-08',
        '2026-12-15',
        '2026-12-22',
      ],
    },
    {
      classId: 'class-wed',
      actorId: 'profile-mariana',
      actorName: 'Mariana Souza',
      dates: [
        '2026-10-07',
        '2026-10-14',
        '2026-10-21',
        '2026-10-28',
        '2026-11-04',
        '2026-11-11',
        '2026-11-18',
        '2026-11-25',
        '2026-12-02',
        '2026-12-09',
        '2026-12-16',
        '2026-12-23',
      ],
    },
    {
      classId: 'class-thu',
      actorId: 'profile-rafael',
      actorName: 'Rafael Oliveira',
      dates: [
        '2026-10-01',
        '2026-10-08',
        '2026-10-15',
        '2026-10-22',
        '2026-10-29',
        '2026-11-05',
        '2026-11-12',
        '2026-11-19',
        '2026-11-26',
        '2026-12-03',
        '2026-12-10',
        '2026-12-17',
      ],
    },
  ];

  for (const schedule of classSchedules) {
    const classStudents = students.filter((s) => s.class_id === schedule.classId);
    for (const date of schedule.dates) {
      for (const student of classStudents) {
        const absence = absencesMap.get(`${student.id}|${date}`);
        const recordId = `att-${student.id}-${date}`;
        const recordedAt = `${date}T16:10:00.000Z`;
        const status: 'present' | 'absent' = absence ? 'absent' : 'present';

        attendance_records.push({
          id: recordId,
          class_id: schedule.classId,
          student_id: student.id,
          lesson_date: date,
          status,
          absence_reason_code: absence?.reason ?? null,
          absence_note: absence?.note ?? null,
          recorded_by: schedule.actorId,
          updated_by: schedule.actorId,
          created_at: recordedAt,
          updated_at: recordedAt,
        });

        attendance_audit_logs.push({
          id: `audit-${recordId}-1`,
          attendance_record_id: recordId,
          class_id: schedule.classId,
          student_id: student.id,
          lesson_date: date,
          action: 'created',
          previous_status: null,
          new_status: status,
          previous_reason_code: null,
          new_reason_code: absence?.reason ?? null,
          previous_note: null,
          new_note: absence?.note ?? null,
          changed_by: schedule.actorId,
          changed_by_name: schedule.actorName,
          changed_at: recordedAt,
        });
      }
    }
  }

  // Exemplo de alteração posterior registrada por administrador para demonstrar auditoria
  const editedRecord = attendance_records.find(
    (r) => r.student_id === 'stu-1' && r.lesson_date === '2026-11-17',
  );
  if (editedRecord) {
    editedRecord.updated_by = 'profile-admin';
    editedRecord.updated_at = '2026-11-18T11:25:00.000Z';
    attendance_audit_logs.push({
      id: 'audit-example-edit',
      attendance_record_id: editedRecord.id,
      class_id: editedRecord.class_id,
      student_id: editedRecord.student_id,
      lesson_date: editedRecord.lesson_date,
      action: 'updated',
      previous_status: 'absent',
      new_status: 'absent',
      previous_reason_code: 'sem_justificativa',
      new_reason_code: 'falta_transporte',
      previous_note: null,
      new_note: null,
      changed_by: 'profile-admin',
      changed_by_name: 'Ana Paula Ferreira (Admin)',
      changed_at: '2026-11-18T11:25:00.000Z',
    });
  }

  return {
    profiles,
    teachers,
    periods,
    classes,
    students,
    attendance_records,
    attendance_audit_logs,
  };
}

let memoryFallback: DemoDatabase | null = null;

function canUseLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function readDemoDb(): DemoDatabase {
  if (!canUseLocalStorage()) {
    if (!memoryFallback) memoryFallback = createSeedDatabase();
    return structuredClone(memoryFallback);
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    const seed = createSeedDatabase();
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function writeDemoDb(db: DemoDatabase): void {
  if (!canUseLocalStorage()) {
    memoryFallback = structuredClone(db);
    return;
  }
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
}

export function updateDemoDb<T>(updater: (db: DemoDatabase) => T): T {
  const db = readDemoDb();
  const result = updater(db);
  writeDemoDb(db);
  return result;
}

export function resetDemoDb(): DemoDatabase {
  const seed = createSeedDatabase();
  writeDemoDb(seed);
  return seed;
}

export function getDemoUserId(): string {
  if (!canUseLocalStorage()) return 'profile-admin';
  return window.localStorage.getItem(DEMO_SESSION_KEY) ?? 'profile-admin';
}

export function setDemoUserId(userId: string): void {
  if (!canUseLocalStorage()) return;
  window.localStorage.setItem(DEMO_SESSION_KEY, userId);
}
