import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/shared/components/Modal';
import {
  validatePeriodInput,
  type Period,
  type PeriodInput,
  type PeriodValidationErrors,
} from '../domain/period';

interface PeriodFormModalProps {
  open: boolean;
  editing: Period | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: PeriodInput) => Promise<void>;
}

const DEFAULT_FORM: PeriodInput = {
  name: '',
  startDate: '2027-01-01',
  endDate: '2027-03-31',
  notes: '',
  isActive: true,
};

export function PeriodFormModal({ open, editing, saving, onClose, onSave }: PeriodFormModalProps) {
  const [form, setForm] = useState<PeriodInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<PeriodValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        name: editing.name,
        startDate: editing.startDate,
        endDate: editing.endDate,
        notes: editing.notes ?? '',
        isActive: editing.isActive,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setErrors({});
  }, [open, editing]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validatePeriodInput(form);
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
      title={editing ? 'Editar período' : 'Novo período'}
      subtitle="Um período costuma durar três meses e pode ser prorrogado alterando a data de término."
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="period-name">Nome do período</label>
          <input
            id="period-name"
            className={`input ${errors.name ? 'has-error' : ''}`}
            placeholder="Ex.: 1º Trimestre 2027"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="period-start">Data de início</label>
            <input
              id="period-start"
              type="date"
              className={`input ${errors.startDate ? 'has-error' : ''}`}
              value={form.startDate}
              onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))}
            />
            {errors.startDate ? <span className="field-error">{errors.startDate}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="period-end">Data de término (pode prorrogar)</label>
            <input
              id="period-end"
              type="date"
              className={`input ${errors.endDate ? 'has-error' : ''}`}
              value={form.endDate}
              onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
            />
            {errors.endDate ? <span className="field-error">{errors.endDate}</span> : null}
          </div>
        </div>

        <div className="field">
          <label htmlFor="period-notes">Observações (opcional)</label>
          <textarea
            id="period-notes"
            className="textarea"
            rows={2}
            placeholder="Ex.: Período prorrogado em 2 semanas por recesso escolar."
            value={form.notes}
            onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
          />
        </div>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
          />
          Período ativo
        </label>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar período'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
