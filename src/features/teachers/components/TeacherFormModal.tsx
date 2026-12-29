import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/shared/components/Modal';
import { PasswordInput } from '@/shared/components/PasswordInput';
import {
  validateCreateTeacher,
  validateUpdateTeacher,
  type CreateTeacherInput,
  type Teacher,
  type TeacherValidationErrors,
  type UpdateTeacherInput,
} from '../domain/teacher';

interface TeacherFormModalProps {
  open: boolean;
  editing: Teacher | null;
  saving: boolean;
  onClose: () => void;
  onCreate: (input: CreateTeacherInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateTeacherInput) => Promise<void>;
}

export function TeacherFormModal({
  open,
  editing,
  saving,
  onClose,
  onCreate,
  onUpdate,
}: TeacherFormModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<TeacherValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setEmail(editing.email);
      setPassword('');
      setActive(editing.active);
    } else {
      setName('');
      setEmail('');
      setPassword('');
      setActive(true);
    }
    setErrors({});
  }, [open, editing]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (editing) {
      const validation = validateUpdateTeacher({ name, email, active });
      if (Object.keys(validation).length > 0) {
        setErrors(validation);
        return;
      }
      setErrors({});
      await onUpdate(editing.id, { name, email, active });
    } else {
      const validation = validateCreateTeacher({ name, email, password });
      if (Object.keys(validation).length > 0) {
        setErrors(validation);
        return;
      }
      setErrors({});
      await onCreate({ name, email, password });
    }
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar professor' : 'Cadastrar professor'}
      subtitle={
        editing
          ? 'Atualize os dados ou situação do professor.'
          : 'Cria o cadastro e a conta de acesso do professor ao sistema.'
      }
      onClose={onClose}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="teacher-name">Nome completo</label>
          <input
            id="teacher-name"
            className={`input ${errors.name ? 'has-error' : ''}`}
            placeholder="Ex.: Carlos Eduardo Lima"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="teacher-email">E-mail de acesso</label>
          <input
            id="teacher-email"
            type="email"
            className={`input ${errors.email ? 'has-error' : ''}`}
            placeholder="professor@casaalianca.org"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {errors.email ? <span className="field-error">{errors.email}</span> : null}
        </div>

        {!editing ? (
          <div className="field">
            <label htmlFor="teacher-password">Senha inicial</label>
            <PasswordInput
              id="teacher-password"
              autoComplete="new-password"
              hasError={Boolean(errors.password)}
              placeholder="Mínimo de 8 caracteres"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password ? <span className="field-error">{errors.password}</span> : null}
            <span className="field-hint">
              Somente administradores podem cadastrar contas de professores.
            </span>
          </div>
        ) : (
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
            />
            Professor ativo no sistema
          </label>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar professor'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
