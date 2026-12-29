import { createDemoId, readDemoDb, updateDemoDb, type DemoPeriodRow } from '@/shared/lib/demoDb';
import type { Period, PeriodInput, PeriodRepository } from '../domain/period';

function mapPeriod(row: DemoPeriodRow): Period {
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

export const demoPeriodRepository: PeriodRepository = {
  async list() {
    const db = readDemoDb();
    return [...db.periods]
      .sort((a, b) => b.start_date.localeCompare(a.start_date))
      .map(mapPeriod);
  },

  async create(input: PeriodInput) {
    return updateDemoDb((db) => {
      const now = new Date().toISOString();
      const row: DemoPeriodRow = {
        id: createDemoId('period'),
        name: input.name.trim(),
        start_date: input.startDate,
        end_date: input.endDate,
        notes: input.notes.trim() || null,
        is_active: input.isActive,
        created_at: now,
        updated_at: now,
      };
      db.periods.push(row);
      return mapPeriod(row);
    });
  },

  async update(id: string, input: PeriodInput) {
    return updateDemoDb((db) => {
      const row = db.periods.find((item) => item.id === id);
      if (!row) {
        throw new Error('Período não encontrado.');
      }
      row.name = input.name.trim();
      row.start_date = input.startDate;
      row.end_date = input.endDate;
      row.notes = input.notes.trim() || null;
      row.is_active = input.isActive;
      row.updated_at = new Date().toISOString();
      return mapPeriod(row);
    });
  },

  async remove(id: string) {
    updateDemoDb((db) => {
      const hasClasses = db.classes.some((item) => item.period_id === id);
      if (hasClasses) {
        throw new Error('Não é possível excluir um período que possui turmas vinculadas.');
      }
      db.periods = db.periods.filter((item) => item.id !== id);
    });
  },
};
