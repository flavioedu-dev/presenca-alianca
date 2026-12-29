import { Check, History, X } from 'lucide-react';
import type { Student } from '@/features/students/domain/student';
import { formatDateTimeBR } from '@/shared/lib/date';
import {
  ABSENCE_REASONS,
  type AttendanceDraftEntry,
  type AttendanceRecord,
  type AttendanceStatus,
} from '../domain/attendance';

interface AttendanceRowProps {
  student: Student;
  draft: AttendanceDraftEntry;
  savedRecord?: AttendanceRecord;
  validationError: string | null;
  dirty: boolean;
  onChange: (next: AttendanceDraftEntry) => void;
  onOpenHistory: (record: AttendanceRecord, studentName: string) => void;
}

export function AttendanceRow({
  student,
  draft,
  savedRecord,
  validationError,
  dirty,
  onChange,
  onOpenHistory,
}: AttendanceRowProps) {
  function handleStatusChange(status: AttendanceStatus) {
    if (status === 'present') {
      onChange({
        studentId: student.id,
        status: 'present',
        absenceReasonCode: null,
        absenceNote: null,
      });
    } else {
      onChange({
        studentId: student.id,
        status: 'absent',
        absenceReasonCode: draft.absenceReasonCode,
        absenceNote: draft.absenceNote,
      });
    }
  }

  return (
    <div className={`attendance-row ${validationError ? 'is-invalid' : ''}`}>
      <div className="attendance-row-main">
        <div className="attendance-student-info">
          <div className="attendance-student-name">
            {student.name}{' '}
            {dirty ? <span className="badge badge-warning">Não salvo</span> : null}
          </div>
          <div className="attendance-student-meta">{student.age} anos</div>
        </div>

        <div className="status-toggle" role="group" aria-label={`Frequência de ${student.name}`}>
          <button
            type="button"
            className={`toggle-btn ${draft.status === 'present' ? 'active-present' : ''}`}
            onClick={() => handleStatusChange('present')}
          >
            <Check size={15} />
            Presente
          </button>
          <button
            type="button"
            className={`toggle-btn ${draft.status === 'absent' ? 'active-absent' : ''}`}
            onClick={() => handleStatusChange('absent')}
          >
            <X size={15} />
            Falta
          </button>
        </div>
      </div>

      {draft.status === 'absent' ? (
        <div className="absence-details">
          <div className="field">
            <label htmlFor={`reason-${student.id}`}>Motivo da falta *</label>
            <select
              id={`reason-${student.id}`}
              className={`select ${validationError ? 'has-error' : ''}`}
              value={draft.absenceReasonCode ?? ''}
              onChange={(event) =>
                onChange({
                  ...draft,
                  absenceReasonCode: event.target.value || null,
                })
              }
            >
              <option value="">Selecione um motivo...</option>
              {ABSENCE_REASONS.map((reason) => (
                <option key={reason.code} value={reason.code}>
                  {reason.label}
                </option>
              ))}
            </select>
            {validationError ? <span className="field-error">{validationError}</span> : null}
          </div>

          <div className="field">
            <label htmlFor={`note-${student.id}`}>Detalhes (opcional)</label>
            <input
              id={`note-${student.id}`}
              className="input"
              placeholder={
                draft.absenceReasonCode === 'outro'
                  ? 'Se desejar, descreva o motivo (opcional).'
                  : 'Observação adicional (opcional).'
              }
              value={draft.absenceNote ?? ''}
              onChange={(event) =>
                onChange({
                  ...draft,
                  absenceNote: event.target.value,
                })
              }
            />
          </div>
        </div>
      ) : null}

      {savedRecord ? (
        <div className="attendance-audit-line">
          <span>
            Último registro por <strong>{savedRecord.updatedByName}</strong> em{' '}
            {formatDateTimeBR(savedRecord.updatedAt)}
          </span>
          <button
            type="button"
            className="btn-link"
            onClick={() => onOpenHistory(savedRecord, student.name)}
          >
            <History size={13} />
            Ver histórico
          </button>
        </div>
      ) : null}
    </div>
  );
}
