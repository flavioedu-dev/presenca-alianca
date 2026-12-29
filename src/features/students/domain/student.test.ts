import { describe, expect, it } from 'vitest';
import { validateStudentInput } from './student';

describe('student domain validation', () => {
  it('aceita alunos entre 9 e 17 anos com nome e turma válidos', () => {
    expect(
      validateStudentInput({ name: 'Ana Clara', age: 9, classId: 'c1', active: true }),
    ).toEqual({});
    expect(
      validateStudentInput({ name: 'Lucas Mendes', age: 17, classId: 'c1', active: true }),
    ).toEqual({});
  });

  it('rejeita idades fora da faixa de 9 a 17 anos', () => {
    expect(
      validateStudentInput({ name: 'Ana Clara', age: 8, classId: 'c1', active: true }).age,
    ).toBeTruthy();
    expect(
      validateStudentInput({ name: 'Lucas Mendes', age: 18, classId: 'c1', active: true }).age,
    ).toBeTruthy();
  });

  it('exige nome e turma', () => {
    const errors = validateStudentInput({ name: ' ', age: 12, classId: '', active: true });
    expect(errors.name).toBeTruthy();
    expect(errors.classId).toBeTruthy();
  });
});
