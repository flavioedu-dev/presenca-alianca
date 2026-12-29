import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type {
  CreateTeacherInput,
  Teacher,
  TeacherRepository,
  UpdateTeacherInput,
} from '../domain/teacher';

interface TeacherRow {
  id: string;
  profile_id: string | null;
  name: string;
  email: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

function mapTeacher(row: TeacherRow): Teacher {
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

export const supabaseTeacherRepository: TeacherRepository = {
  async list() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('teachers')
      .select('id, profile_id, name, email, active, created_at, updated_at')
      .order('name', { ascending: true });

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar professores.'));
    return (data as TeacherRow[]).map(mapTeacher);
  },

  async create(input: CreateTeacherInput) {
    const supabase = getSupabaseClient();
    // A criação de conta Auth ocorre exclusivamente na Edge Function protegida.
    const { data, error } = await supabase.functions.invoke<{ teacher?: TeacherRow; error?: string }>(
      'create-teacher-account',
      {
        body: {
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          password: input.password,
        },
      },
    );

    if (error) {
      throw new Error(
        getFriendlyErrorMessage(
          error,
          'Não foi possível criar a conta do professor. Verifique se a função "create-teacher-account" está publicada no Supabase.',
        ),
      );
    }

    if (data?.error || !data?.teacher) {
      throw new Error(data?.error ?? 'Não foi possível criar a conta do professor.');
    }

    return mapTeacher(data.teacher);
  },

  async update(id: string, input: UpdateTeacherInput) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('teachers')
      .update({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        active: input.active,
      })
      .eq('id', id)
      .select('id, profile_id, name, email, active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao atualizar professor.'));
    return mapTeacher(data as TeacherRow);
  },
};
