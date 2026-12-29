import type { AuthenticatedUser } from '@/shared/types/common';

export const MIN_STUDENT_AGE = 9;
export const MAX_STUDENT_AGE = 17;

export interface Student {
  id: string;
  name: string;
  age: number;
  classId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentInput {
  name: string;
  age: number;
  classId: string;
  active: boolean;
}

export interface StudentValidationErrors {
  name?: string;
  age?: string;
  classId?: string;
}

export function validateStudentInput(input: StudentInput): StudentValidationErrors {
  const errors: StudentValidationErrors = {};

  if (input.name.trim().length < 2) {
    errors.name = 'Informe o nome completo do aluno.';
  }

  if (!Number.isInteger(input.age) || input.age < MIN_STUDENT_AGE || input.age > MAX_STUDENT_AGE) {
    errors.age = `A idade deve estar entre ${MIN_STUDENT_AGE} e ${MAX_STUDENT_AGE} anos.`;
  }

  if (!input.classId) {
    errors.classId = 'Selecione a turma do aluno.';
  }

  return errors;
}

export interface StudentRepository {
  list(user: AuthenticatedUser, classId?: string): Promise<Student[]>;
  create(input: StudentInput, user: AuthenticatedUser): Promise<Student>;
  update(id: string, input: StudentInput, user: AuthenticatedUser): Promise<Student>;
  remove(id: string, user: AuthenticatedUser): Promise<void>;
}
