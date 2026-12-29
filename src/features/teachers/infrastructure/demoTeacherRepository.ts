import { createDemoId, readDemoDb, updateDemoDb, type DemoTeacherRow } from '@/shared/lib/demoDb';
import type {
  CreateTeacherInput,
  Teacher,
  TeacherRepository,
  UpdateTeacherInput,
} from '../domain/teacher';

function mapTeacher(row: DemoTeacherRow): Teacher {
  return {
    id: row.id,
    profileId: row.profile_id,
    name: row.name,
    email: row.email,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const demoTeacherRepository: TeacherRepository = {
  async list() {
    const db = readDemoDb();
    return [...db.teachers]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .map(mapTeacher);
  },

  async create(input: CreateTeacherInput) {
    return updateDemoDb((db) => {
      const email = input.email.trim().toLowerCase();
      const name = input.name.trim();

      if (db.teachers.some((t) => t.email.toLowerCase() === email)) {
        throw new Error('Já existe um professor cadastrado com este e-mail.');
      }

      const now = new Date().toISOString();
      const profileId = createDemoId('profile');
      const teacherId = createDemoId('teacher');

      db.profiles.push({
        id: profileId,
        full_name: name,
        email,
        role: 'teacher',
        active: true,
      });

      const teacherRow: DemoTeacherRow = {
        id: teacherId,
        profile_id: profileId,
        name,
        email,
        active: true,
        created_at: now,
        updated_at: now,
      };
      db.teachers.push(teacherRow);
      return mapTeacher(teacherRow);
    });
  },

  async update(id: string, input: UpdateTeacherInput) {
    return updateDemoDb((db) => {
      const row = db.teachers.find((item) => item.id === id);
      if (!row) {
        throw new Error('Professor não encontrado.');
      }

      const email = input.email.trim().toLowerCase();
      if (db.teachers.some((t) => t.id !== id && t.email.toLowerCase() === email)) {
        throw new Error('Já existe outro professor cadastrado com este e-mail.');
      }

      row.name = input.name.trim();
      row.email = email;
      row.active = input.active;
      row.updated_at = new Date().toISOString();

      if (row.profile_id) {
        const profile = db.profiles.find((p) => p.id === row.profile_id);
        if (profile) {
          profile.full_name = row.name;
          profile.email = row.email;
          profile.active = row.active;
        }
      }

      return mapTeacher(row);
    });
  },
};
