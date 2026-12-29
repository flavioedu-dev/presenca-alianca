import { getSupabaseClient } from '@/shared/lib/supabase';
import { getFriendlyErrorMessage } from '@/shared/lib/errors';
import type { Period, PeriodInput, PeriodRepository } from '../domain/period';

interface PeriodRow {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

function mapPeriod(row: PeriodRow): Period {
  return {
    id: row.id,
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    notes: row.notes,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const supabasePeriodRepository: PeriodRepository = {
  async list() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('periods')
      .select('id, name, start_date, end_date, notes, is_active, created_at, updated_at')
      .order('start_date', { ascending: false });

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao carregar períodos.'));
    return (data as PeriodRow[]).map(mapPeriod);
  },

  async create(input: PeriodInput) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('periods')
      .insert({
        name: input.name.trim(),
        start_date: input.startDate,
        end_date: input.endDate,
        notes: input.notes.trim() || null,
        is_active: input.isActive,
      })
      .select('id, name, start_date, end_date, notes, is_active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao cadastrar período.'));
    return mapPeriod(data as PeriodRow);
  },

  async update(id: string, input: PeriodInput) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('periods')
      .update({
        name: input.name.trim(),
        start_date: input.startDate,
        end_date: input.endDate,
        notes: input.notes.trim() || null,
        is_active: input.isActive,
      })
      .eq('id', id)
      .select('id, name, start_date, end_date, notes, is_active, created_at, updated_at')
      .single();

    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao atualizar período.'));
    return mapPeriod(data as PeriodRow);
  },

  async remove(id: string) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('periods').delete().eq('id', id);
    if (error) throw new Error(getFriendlyErrorMessage(error, 'Erro ao excluir período.'));
  },
};
