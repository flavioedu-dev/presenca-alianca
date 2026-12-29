import type { AuthenticatedUser, Weekday } from '@/shared/types/common';

export interface ClassGroup {
  id: string;
  name: string;
  periodId: string;
  teacherId: string;
  weekday: Weekday;
  startTime: string;
  durationMinutes: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClassGroupInput {
  name: string;
  periodId: string;
  teacherId: string;
  weekday: Weekday;
  startTime: string;
  durationMinutes: number;
  active: boolean;
}

export interface ClassValidationErrors {
  name?: string;
  periodId?: string;
  teacherId?: string;
  startTime?: string;
  durationMinutes?: string;
}

export function validateClassInput(input: ClassGroupInput): ClassValidationErrors {
  const errors: ClassValidationErrors = {};

  if (input.name.trim().length < 2) {
    errors.name = 'Informe um nome para a turma.';
  }
  if (!input.periodId) {
    errors.periodId = 'Selecione o período.';
  }
  if (!input.teacherId) {
    errors.teacherId = 'Selecione o professor responsável.';
  }
  if (!/^\d{2}:\d{2}/.test(input.startTime)) {
    errors.startTime = 'Informe um horário válido.';
  }
  if (
    !Number.isFinite(input.durationMinutes) ||
    input.durationMinutes < 15 ||
    input.durationMinutes > 240
  ) {
    errors.durationMinutes = 'A duração deve estar entre 15 e 240 minutos.';
  }

  return errors;
}

export interface ClassRepository {
  list(user: AuthenticatedUser): Promise<ClassGroup[]>;
  create(input: ClassGroupInput, user: AuthenticatedUser): Promise<ClassGroup>;
  update(id: string, input: ClassGroupInput, user: AuthenticatedUser): Promise<ClassGroup>;
  remove(id: string, user: AuthenticatedUser): Promise<void>;
}
