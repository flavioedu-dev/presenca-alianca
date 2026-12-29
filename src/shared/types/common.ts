export type UserRole = 'admin' | 'teacher';

/** 0 = Domingo, 1 = Segunda, ..., 6 = Sábado */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  teacherId: string | null;
}

export const WEEKDAY_OPTIONS: ReadonlyArray<{ value: Weekday; label: string; short: string }> = [
  { value: 1, label: 'Segunda-feira', short: 'Seg' },
  { value: 2, label: 'Terça-feira', short: 'Ter' },
  { value: 3, label: 'Quarta-feira', short: 'Qua' },
  { value: 4, label: 'Quinta-feira', short: 'Qui' },
  { value: 5, label: 'Sexta-feira', short: 'Sex' },
  { value: 6, label: 'Sábado', short: 'Sáb' },
  { value: 0, label: 'Domingo', short: 'Dom' },
];

export function getWeekdayLabel(day: Weekday): string {
  return WEEKDAY_OPTIONS.find((item) => item.value === day)?.label ?? 'Dia indefinido';
}

export function getWeekdayShort(day: Weekday): string {
  return WEEKDAY_OPTIONS.find((item) => item.value === day)?.short ?? '-';
}
