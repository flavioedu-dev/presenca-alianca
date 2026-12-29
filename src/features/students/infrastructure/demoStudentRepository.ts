import {
  createDemoId,
  readDemoDb,
  updateDemoDb,
  type DemoDatabase,
  type DemoStudentRow,
} from '@/shared/lib/demoDb';
import type { AuthenticatedUser } from '@/shared/types/common';
import type { Student, StudentInput, StudentRepository } from '../domain/student';

function mapStudent(row: DemoStudentRow): Student {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    classId: row.class_id,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getAllowedClassIds(db: DemoDatabase, user: AuthenticatedUser): Set<string> {
  if (user.role === 'admin') {
    return new Set(db.classes.map((c) => c.id));
  }
  return new Set(db.classes.filter((c) => c.teacher_id === user.teacherId).map((c) => c.id));
}

export const demoStudentRepository: StudentRepository = {
  async list(user: AuthenticatedUser, classId?: string) {
    const db = readDemoDb();
    const allowed = getAllowedClassIds(db, user);

    return db.students
      .filter((s) => allowed.has(s.class_id) && (!classId || s.class_id === classId))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .map(mapStudent);
  },

  async create(input: StudentInput, user: AuthenticatedUser) {
    return updateDemoDb((db) => {
      const allowed = getAllowedClassIds(db, user);
      if (!allowed.has(input.classId)) {
        throw new Error('Você não tem permissão para cadastrar alunos nesta turma.');
      }
      const now = new Date().toISOString();
      const row: DemoStudentRow = {
        id: createDemoId('student'),
        name: input.name.trim(),
        age: input.age,
        class_id: input.classId,
        active: input.active,
        created_at: now,
        updated_at: now,
      };
      db.students.push(row);
      return mapStudent(row);
    });
  },

  async update(id: string, input: StudentInput, user: AuthenticatedUser) {
    return updateDemoDb((db) => {
      const row = db.students.find((item) => item.id === id);
      if (!row) throw new Error('Aluno não encontrado.');

      const allowed = getAllowedClassIds(db, user);
      if (!allowed.has(row.class_id) || !allowed.has(input.classId)) {
        throw new Error('Você não tem permissão para editar este aluno.');
      }

      row.name = input.name.trim();
      row.age = input.age;
      row.class_id = input.classId;
      row.active = input.active;
      row.updated_at = new Date().toISOString();
      return mapStudent(row);
    });
  },

  async remove(id: string, user: AuthenticatedUser) {
    updateDemoDb((db) => {
      const row = db.students.find((item) => item.id === id);
      if (!row) throw new Error('Aluno não encontrado.');

      const allowed = getAllowedClassIds(db, user);
      if (!allowed.has(row.class_id)) {
        throw new Error('Você não tem permissão para excluir este aluno.');
      }

      db.students = db.students.filter((item) => item.id !== id);
      db.attendance_records = db.attendance_records.filter((r) => r.student_id !== id);
      db.attendance_audit_logs = db.attendance_audit_logs.filter((l) => l.student_id !== id);
    });
  },
};
