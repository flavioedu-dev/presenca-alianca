import { createDemoId, readDemoDb, updateDemoDb, type DemoClassRow } from '@/shared/lib/demoDb';
import type { AuthenticatedUser } from '@/shared/types/common';
import type { ClassGroup, ClassGroupInput, ClassRepository } from '../domain/classGroup';

function mapClass(row: DemoClassRow): ClassGroup {
  return {
    id: row.id,
    name: row.name,
    periodId: row.period_id,
    teacherId: row.teacher_id,
    weekday: row.weekday,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertTeacherScope(teacherId: string, user: AuthenticatedUser): void {
  if (user.role === 'teacher' && teacherId !== user.teacherId) {
    throw new Error('Você só pode gerenciar turmas sob sua responsabilidade.');
  }
}

export const demoClassRepository: ClassRepository = {
  async list(user: AuthenticatedUser) {
    const db = readDemoDb();
    const filtered =
      user.role === 'admin'
        ? db.classes
        : db.classes.filter((item) => item.teacher_id === user.teacherId);

    return [...filtered]
      .sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time))
      .map(mapClass);
  },

  async create(input: ClassGroupInput, user: AuthenticatedUser) {
    assertTeacherScope(input.teacherId, user);
    return updateDemoDb((db) => {
      const now = new Date().toISOString();
      const row: DemoClassRow = {
        id: createDemoId('class'),
        name: input.name.trim(),
        period_id: input.periodId,
        teacher_id: input.teacherId,
        weekday: input.weekday,
        start_time: input.startTime.slice(0, 5),
        duration_minutes: input.durationMinutes,
        active: input.active,
        created_at: now,
        updated_at: now,
      };
      db.classes.push(row);
      return mapClass(row);
    });
  },

  async update(id: string, input: ClassGroupInput, user: AuthenticatedUser) {
    return updateDemoDb((db) => {
      const row = db.classes.find((item) => item.id === id);
      if (!row) throw new Error('Turma não encontrada.');
      assertTeacherScope(row.teacher_id, user);
      assertTeacherScope(input.teacherId, user);

      row.name = input.name.trim();
      row.period_id = input.periodId;
      row.teacher_id = input.teacherId;
      row.weekday = input.weekday;
      row.start_time = input.startTime.slice(0, 5);
      row.duration_minutes = input.durationMinutes;
      row.active = input.active;
      row.updated_at = new Date().toISOString();
      return mapClass(row);
    });
  },

  async remove(id: string, user: AuthenticatedUser) {
    updateDemoDb((db) => {
      const row = db.classes.find((item) => item.id === id);
      if (!row) throw new Error('Turma não encontrada.');
      assertTeacherScope(row.teacher_id, user);

      const hasStudents = db.students.some((student) => student.class_id === id);
      if (hasStudents) {
        throw new Error('Não é possível excluir uma turma que possui alunos vinculados.');
      }

      db.classes = db.classes.filter((item) => item.id !== id);
    });
  },
};
