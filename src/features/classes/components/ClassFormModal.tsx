import { useEffect, useState, type FormEvent } from 'react';
import type { Period } from '@/features/periods/domain/period';
import type { Teacher } from '@/features/teachers/domain/teacher';
import { Modal } from '@/shared/components/Modal';
import { WEEKDAY_OPTIONS, type AuthenticatedUser, type Weekday } from '@/shared/types/common';
import {
  validateClassInput,
  type ClassGroup,
  type ClassGroupInput,
  type ClassValidationErrors,
} from '../domain/classGroup';

interface ClassFormModalProps {
  open: boolean;
  editing: ClassGroup | null;
  saving: boolean;
  currentUser: AuthenticatedUser;
  periods: Period[];
  teachers: Teacher[];
  onClose: () => void;
  onSave: (input: ClassGroupInput) => Promise<void>;
}

export function ClassFormModal({
  open,
  editing,
  saving,
  currentUser,
  periods,
  teachers,
  onClose,
  onSave,
}: ClassFormModalProps) {
  const isAdmin = currentUser.role === 'admin';
  const [form, setForm] = useState<ClassGroupInput>({
    name: '',
    periodId: '',
    teacherId: '',
    weekday: 2,
    startTime: '14:00',
    durationMinutes: 60,
    active: true,
  });
  const [errors, setErrors] = useState<ClassValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: editing.name,
        periodId: editing.periodId,
        teacherId: editing.teacherId,
        weekday: editing.weekday,
        startTime: editing.startTime,
        durationMinutes: editing.durationMinutes,
        active: editing.active,
      });
    } else {
      const defaultPeriod = periods.find((p) => p.isActive) ?? periods[0];
      const defaultTeacherId = isAdmin
        ? (teachers.find((t) => t.active)?.id ?? '')
        : (currentUser.teacherId ?? '');

      setForm({
        name: '',
        periodId: defaultPeriod?.id ?? '',
        teacherId: defaultTeacherId,
        weekday: 2,
        startTime: '14:00',
        durationMinutes: 60,
        active: true,
      });
    }
    setErrors({});
  }, [open, editing, periods, teachers, isAdmin, currentUser.teacherId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateClassInput(form);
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
      title={editing ? 'Editar turma' : 'Nova turma'}
      subtitle="Cada turma pertence a um professor e a um período, com aula semanal."
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="class-name">Nome da turma</label>
          <input
            id="class-name"
            className={`input ${errors.name ? 'has-error' : ''}`}
            placeholder="Ex.: Informática — Turma A (Terça)"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="class-period">Período</label>
            <select
              id="class-period"
              className={`select ${errors.periodId ? 'has-error' : ''}`}
              value={form.periodId}
              onChange={(event) => setForm((prev) => ({ ...prev, periodId: event.target.value }))}
            >
              <option value="">Selecione um período</option>
              {periods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.name}
                </option>
              ))}
            </select>
            {errors.periodId ? <span className="field-error">{errors.periodId}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="class-teacher">Professor responsável</label>
            {isAdmin ? (
              <select
                id="class-teacher"
                className={`select ${errors.teacherId ? 'has-error' : ''}`}
                value={form.teacherId}
                onChange={(event) => setForm((prev) => ({ ...prev, teacherId: event.target.value }))}
              >
                <option value="">Selecione um professor</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="class-teacher"
                className="input"
                value={currentUser.fullName}
                disabled
              />
            )}
            {errors.teacherId ? <span className="field-error">{errors.teacherId}</span> : null}
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="class-weekday">Dia da semana</label>
            <select
              id="class-weekday"
              className="select"
              value={form.weekday}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, weekday: Number(event.target.value) as Weekday }))
              }
            >
              {WEEKDAY_OPTIONS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="class-time">Horário</label>
              <input
                id="class-time"
                type="time"
                className={`input ${errors.startTime ? 'has-error' : ''}`}
                value={form.startTime}
                onChange={(event) => setForm((prev) => ({ ...prev, startTime: event.target.value }))}
              />
              {errors.startTime ? <span className="field-error">{errors.startTime}</span> : null}
            </div>

            <div className="field">
              <label htmlFor="class-duration">Duração (min)</label>
              <input
                id="class-duration"
                type="number"
                min={15}
                max={240}
                className={`input ${errors.durationMinutes ? 'has-error' : ''}`}
                value={form.durationMinutes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, durationMinutes: Number(event.target.value) }))
                }
              />
              {errors.durationMinutes ? (
                <span className="field-error">{errors.durationMinutes}</span>
              ) : null}
            </div>
          </div>
        </div>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
          />
          Turma ativa
        </label>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar turma'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
