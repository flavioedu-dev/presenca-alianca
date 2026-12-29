import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { AuthenticatedUser, Weekday } from '@/shared/types/common';
import type { ClassGroup, ClassGroupInput, ClassRepository } from '../domain/classGroup';

interface ClassRow {
  id: string;
  name: string;
  period_id: string;
  teacher_id: string;
  weekday: number;
  start_time: string;
  duration_minutes: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

function mapClass(row: ClassRow): ClassGroup {
  return {
    id: row.id,
    name: row.name,
    periodId: row.period_id,
    teacherId: row.teacher_id,
    weekday: row.weekday as Weekday,
    startTime: row.start_time.slice(0, 5),
    durationMinutes: row.duration_minutes,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const supabaseClassRepository: ClassRepository = {
  async list(_user: AuthenticatedUser) {
    const supabase = getSupabaseClient();
    // RLS já filtra automaticamente as turmas do professor autenticado.
    const { data, error } = await supabase
      .from('classes')
      .select('id, name, period_id, teacher_id, weekday, start_time, duration_minutes, active, created_at, updated_at')
      .order('weekday', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar turmas.'));
    return (data as ClassRow[]).map(mapClass);
  },

  async create(input: ClassGroupInput, user: AuthenticatedUser) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('classes')
      .insert({
        name: input.name.trim(),
        period_id: input.periodId,
        teacher_id: input.teacherId,
        weekday: input.weekday,
        start_time: input.startTime.slice(0, 5),
        duration_minutes: input.durationMinutes,
        active: input.active,
        created_by: user.id,
      })
      .select('id, name, period_id, teacher_id, weekday, start_time, duration_minutes, active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao cadastrar turma.'));
    return mapClass(data as ClassRow);
  },

  async update(id: string, input: ClassGroupInput) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('classes')
      .update({
        name: input.name.trim(),
        period_id: input.periodId,
        teacher_id: input.teacherId,
        weekday: input.weekday,
        start_time: input.startTime.slice(0, 5),
        duration_minutes: input.durationMinutes,
        active: input.active,
      })
      .eq('id', id)
      .select('id, name, period_id, teacher_id, weekday, start_time, duration_minutes, active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao atualizar turma.'));
    return mapClass(data as ClassRow);
  },

  async remove(id: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao excluir turma.'));
  },
};
