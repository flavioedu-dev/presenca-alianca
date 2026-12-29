import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser } from '@/shared/types/common';
import type { Student, StudentInput, StudentRepository } from '../domain/student';

interface StudentRow {
  id: string;
  name: string;
  age: number;
  class_id: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

function mapStudent(row: StudentRow): Student {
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

export const supabaseStudentRepository: StudentRepository = {
  async list(_user: AuthenticatedUser, classId?: string) {
    const supabase = getSupabaseClient();
    let query = supabase
      .from('students')
      .select('id, name, age, class_id, active, created_at, updated_at')
      .order('name', { ascending: true });

    if (classId) {
      query = query.eq('class_id', classId);
    }

    const { data, error } = await query;
    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar alunos.'));
    return (data as StudentRow[]).map(mapStudent);
  },

  async create(input: StudentInput, user: AuthenticatedUser) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students')
      .insert({
        name: input.name.trim(),
        age: input.age,
        class_id: input.classId,
        active: input.active,
        created_by: user.id,
      })
      .select('id, name, age, class_id, active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao cadastrar aluno.'));
    return mapStudent(data as StudentRow);
  },

  async update(id: string, input: StudentInput) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('students')
      .update({
        name: input.name.trim(),
        age: input.age,
        class_id: input.classId,
        active: input.active,
      })
      .eq('id', id)
      .select('id, name, age, class_id, active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao atualizar aluno.'));
    return mapStudent(data as StudentRow);
  },

  async remove(id: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao excluir aluno.'));
  },
};
