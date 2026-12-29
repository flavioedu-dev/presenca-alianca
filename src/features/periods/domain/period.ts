export interface Period {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PeriodInput {
  name: string;
  startDate: string;
  endDate: string;
  notes: string;
  isActive: boolean;
}

export interface PeriodValidationErrors {
  name?: string;
  startDate?: string;
  endDate?: string;
}

export function validatePeriodInput(input: PeriodInput): PeriodValidationErrors {
  const errors: PeriodValidationErrors = {};

  if (input.name.trim().length < 2) {
    errors.name = 'Informe um nome com pelo menos 2 caracteres.';
  }

  if (!input.startDate) {
    errors.startDate = 'Informe a data de início.';
  }

  if (!input.endDate) {
    errors.endDate = 'Informe a data de término.';
  } else if (input.startDate && input.endDate < input.startDate) {
    errors.endDate = 'A data de término não pode ser anterior à data de início.';
  }

  return errors;
}

export interface PeriodRepository {
  list(): Promise<Period[]>;
  create(input: PeriodInput): Promise<Period>;
  update(id: string, input: PeriodInput): Promise<Period>;
  remove(id: string): Promise<void>;
}
