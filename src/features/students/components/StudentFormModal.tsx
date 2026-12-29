import { useEffect, useState, type FormEvent } from 'react';
import type { ClassGroup } from '@/features/classes/domain/classGroup';
import { Modal } from '@/shared/components/Modal';
import {
  MAX_STUDENT_AGE,
  MIN_STUDENT_AGE,
  validateStudentInput,
  type Student,
  type StudentInput,
  type StudentValidationErrors,
} from '../domain/student';

interface StudentFormModalProps {
  open: boolean;
  editing: Student | null;
  saving: boolean;
  classes: ClassGroup[];
  defaultClassId?: string;
  onClose: () => void;
  onSave: (input: StudentInput) => Promise<void>;
}

export function StudentFormModal({
  open,
  editing,
  saving,
  classes,
  defaultClassId,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const [form, setForm] = useState<StudentInput>({
    name: '',
    age: 12,
    classId: '',
    active: true,
  });
  const [errors, setErrors] = useState<StudentValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: editing.name,
        age: editing.age,
        classId: editing.classId,
        active: editing.active,
      });
    } else {
      setForm({
        name: '',
        age: 12,
        classId: defaultClassId || classes[0]?.id || '',
        active: true,
      });
    }
    setErrors({});
  }, [open, editing, classes, defaultClassId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateStudentInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    await onSave(form);
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar aluno' : 'Cadastrar aluno'}
      subtitle="Alunos da oficina têm entre 9 e 17 anos e ficam vinculados a uma turma no período."
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="student-name">Nome completo</label>
          <input
            id="student-name"
            className={`input ${errors.name ? 'has-error' : ''}`}
            placeholder="Ex.: Lucas Gabriel Mendes"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="student-age">Idade (anos)</label>
            <input
              id="student-age"
              type="number"
              min={MIN_STUDENT_AGE}
              max={MAX_STUDENT_AGE}
              className={`input ${errors.age ? 'has-error' : ''}`}
              value={form.age}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, age: Number(event.target.value) }))
              }
            />
            {errors.age ? (
              <span className="field-error">{errors.age}</span>
            ) : (
              <span className="field-hint">
                Faixa etária permitida: {MIN_STUDENT_AGE} a {MAX_STUDENT_AGE} anos.
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="student-class">Turma</label>
            <select
              id="student-class"
              className={`select ${errors.classId ? 'has-error' : ''}`}
              value={form.classId}
              onChange={(event) => setForm((prev) => ({ ...prev, classId: event.target.value }))}
            >
              <option value="">Selecione uma turma</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            {errors.classId ? <span className="field-error">{errors.classId}</span> : null}
          </div>
        </div>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
          />
          Aluno ativo na turma
        </label>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar aluno'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
