export interface Teacher {
  id: string;
  profileId: string | null;
  name: string;
  email: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTeacherInput {
  name: string;
  email: string;
  password: string;
}

export interface UpdateTeacherInput {
  name: string;
  email: string;
  active: boolean;
}

export interface TeacherValidationErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function validateCreateTeacher(input: CreateTeacherInput): TeacherValidationErrors {
  const errors: TeacherValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Informe o nome completo do professor.';
  }
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Informe um e-mail válido.';
  }
  if (input.password.length < 8) {
    errors.password = 'A senha inicial deve ter pelo menos 8 caracteres.';
  }
  return errors;
}

export function validateUpdateTeacher(input: UpdateTeacherInput): TeacherValidationErrors {
  const errors: TeacherValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Informe o nome completo do professor.';
  }
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Informe um e-mail válido.';
  }
  return errors;
}

export interface TeacherRepository {
  list(): Promise<Teacher[]>;
  create(input: CreateTeacherInput): Promise<Teacher>;
  update(id: string, input: UpdateTeacherInput): Promise<Teacher>;
}
